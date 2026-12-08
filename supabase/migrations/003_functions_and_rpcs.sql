-- ============================================================================
-- LAFEYA Migration 003: PostgreSQL RPC Functions (Atomic Queue & Business Logic)
-- Jalankan file ini setelah 002_rls_and_storage.sql.
-- ============================================================================

-- Helper internal untuk menyusun ulang posisi & estimasi tunggu antrean aktif
-- CATATAN KEAMANAN: Fungsi internal ini tidak boleh dipanggil langsung dari client.
CREATE OR REPLACE FUNCTION public.recalculate_branch_queue(
    p_branch_id uuid,
    p_booking_date date
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    WITH ranked AS (
        SELECT
            id,
            ROW_NUMBER() OVER (ORDER BY booking_time ASC, created_at ASC) AS new_pos
        FROM public.bookings
        WHERE branch_id = p_branch_id
          AND booking_date = p_booking_date
          AND status = 'active'
          AND queue_status <> 'completed'
    )
    UPDATE public.bookings b
    SET
        queue_position = r.new_pos,
        estimated_wait_minutes = CASE
            WHEN b.queue_status IN ('in_progress', 'ready') THEN 0
            ELSE GREATEST(0, (r.new_pos - 1) * 15)
        END
    FROM ranked r
    WHERE b.id = r.id;
END;
$$;

-- 1. Cek slot jadwal yang tidak tersedia secara real-time (zona waktu Asia/Jakarta)
CREATE OR REPLACE FUNCTION public.get_available_slots(
    p_branch_id uuid,
    p_stylist_id uuid,
    p_booking_date date
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
    v_now_time text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI');
    v_is_closed boolean := false;
    v_reason text := '';
    v_blocked_times text[] := '{}';
    v_booked_times text[] := '{}';
    v_past_times text[] := '{}';
    v_unavailable text[] := '{}';
    v_standard_slots text[] := ARRAY['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
BEGIN
    IF p_booking_date < v_today THEN
        RETURN jsonb_build_object(
            'is_closed', true,
            'close_reason', 'Tanggal yang dipilih sudah berlalu.',
            'unavailable_slots', v_standard_slots
        );
    END IF;

    -- Cek apakah cabang atau stylist libur seharian
    SELECT true, COALESCE(reason, '')
    INTO v_is_closed, v_reason
    FROM public.branch_schedules
    WHERE branch_id = p_branch_id
      AND schedule_date = p_booking_date
      AND is_closed_full_day = true
      AND (stylist_id IS NULL OR stylist_id = p_stylist_id)
    LIMIT 1;

    -- Kumpulkan slot yang diblokir admin/pegawai
    SELECT COALESCE(array_agg(DISTINCT blocked_time), '{}')
    INTO v_blocked_times
    FROM public.branch_schedules
    WHERE branch_id = p_branch_id
      AND schedule_date = p_booking_date
      AND is_closed_full_day = false
      AND blocked_time IS NOT NULL
      AND (stylist_id IS NULL OR stylist_id = p_stylist_id);

    -- Kumpulkan slot yang sudah di-booking aktif untuk stylist di tanggal tersebut
    IF p_stylist_id IS NOT NULL THEN
        SELECT COALESCE(array_agg(DISTINCT booking_time), '{}')
        INTO v_booked_times
        FROM public.bookings
        WHERE branch_id = p_branch_id
          AND stylist_id = p_stylist_id
          AND booking_date = p_booking_date
          AND status = 'active';
    END IF;

    -- Tandai slot hari ini yang jamnya sudah lewat di zona waktu Asia/Jakarta
    IF p_booking_date = v_today THEN
        SELECT COALESCE(array_agg(slot), '{}')
        INTO v_past_times
        FROM unnest(v_standard_slots) AS slot
        WHERE slot <= v_now_time;
    END IF;

    SELECT COALESCE(array_agg(DISTINCT t), '{}')
    INTO v_unavailable
    FROM unnest(v_blocked_times || v_booked_times || v_past_times) AS t;

    RETURN jsonb_build_object(
        'is_closed', COALESCE(v_is_closed, false),
        'close_reason', COALESCE(v_reason, ''),
        'unavailable_slots', COALESCE(v_unavailable, '{}')
    );
END;
$$;

-- 2. Buat reservasi + nomor antrean atomik (bebas nomor ganda & double booking)
CREATE OR REPLACE FUNCTION public.create_booking_atomic(
    p_branch_id uuid,
    p_service_id uuid,
    p_stylist_id uuid,
    p_booking_date date,
    p_booking_time text,
    p_notes text DEFAULT ''
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid;
    v_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
    v_now_time text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI');
    v_branch public.branches%ROWTYPE;
    v_service public.services%ROWTYPE;
    v_stylist public.stylists%ROWTYPE;
    v_seq integer;
    v_queue_number text;
    v_position integer;
    v_wait_minutes integer;
    v_booking public.bookings%ROWTYPE;
    v_closed boolean := false;
    v_slot_blocked boolean := false;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Silakan login terlebih dahulu untuk membuat reservasi.';
    END IF;

    IF p_booking_date IS NULL OR p_booking_date < v_today THEN
        RAISE EXCEPTION 'Tanggal reservasi tidak boleh di masa lalu.';
    END IF;

    IF p_booking_time IS NULL OR p_booking_time !~ '^\d{2}:\d{2}$' THEN
        RAISE EXCEPTION 'Format jam reservasi tidak valid (gunakan HH:MM).';
    END IF;

    IF p_booking_date = v_today AND p_booking_time <= v_now_time THEN
        RAISE EXCEPTION 'Jam reservasi % sudah terlewat untuk hari ini.', p_booking_time;
    END IF;

    SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id AND is_active = true;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cabang salon tidak ditemukan atau sedang nonaktif.';
    END IF;

    SELECT * INTO v_service FROM public.services WHERE id = p_service_id AND is_active = true;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Layanan tidak ditemukan atau sedang nonaktif.';
    END IF;

    SELECT * INTO v_stylist FROM public.stylists WHERE id = p_stylist_id AND is_active = true;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Stylist tidak ditemukan atau sedang nonaktif.';
    END IF;

    IF v_stylist.branch_id IS NOT NULL AND v_stylist.branch_id <> p_branch_id THEN
        RAISE EXCEPTION 'Stylist yang dipilih tidak bertugas di cabang ini.';
    END IF;

    IF COALESCE(array_length(v_stylist.categories, 1), 0) > 0
       AND NOT (v_service.category = ANY(v_stylist.categories)) THEN
        RAISE EXCEPTION 'Stylist yang dipilih tidak menangani kategori layanan %.', v_service.category;
    END IF;

    -- Cek apakah cabang/stylist libur atau jam diblokir
    SELECT EXISTS (
        SELECT 1 FROM public.branch_schedules
        WHERE branch_id = p_branch_id
          AND schedule_date = p_booking_date
          AND is_closed_full_day = true
          AND (stylist_id IS NULL OR stylist_id = p_stylist_id)
    ) INTO v_closed;

    IF v_closed THEN
        RAISE EXCEPTION 'Cabang atau stylist libur pada tanggal yang dipilih.';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.branch_schedules
        WHERE branch_id = p_branch_id
          AND schedule_date = p_booking_date
          AND is_closed_full_day = false
          AND blocked_time = p_booking_time
          AND (stylist_id IS NULL OR stylist_id = p_stylist_id)
    ) INTO v_slot_blocked;

    IF v_slot_blocked THEN
        RAISE EXCEPTION 'Slot jam % sedang tidak tersedia.', p_booking_time;
    END IF;

    -- Cek konflik jadwal stylist
    IF EXISTS (
        SELECT 1 FROM public.bookings
        WHERE branch_id = p_branch_id
          AND stylist_id = p_stylist_id
          AND booking_date = p_booking_date
          AND booking_time = p_booking_time
          AND status = 'active'
    ) THEN
        RAISE EXCEPTION 'Jadwal stylist pada % pukul % sudah terisi. Silakan pilih jam lain.', p_booking_date, p_booking_time;
    END IF;

    -- Generate nomor antrean harian secara atomik per cabang
    INSERT INTO public.daily_queue_counters (branch_id, queue_date, last_seq)
    VALUES (p_branch_id, p_booking_date, 1)
    ON CONFLICT (branch_id, queue_date)
    DO UPDATE SET last_seq = public.daily_queue_counters.last_seq + 1
    RETURNING last_seq INTO v_seq;

    v_queue_number := 'A-' || lpad(v_seq::text, 3, '0');

    -- Hitung posisi antrean sementara sebelum recalculation
    SELECT COUNT(*) + 1
    INTO v_position
    FROM public.bookings
    WHERE branch_id = p_branch_id
      AND booking_date = p_booking_date
      AND status = 'active'
      AND queue_status <> 'completed';

    v_wait_minutes := GREATEST(0, (v_position - 1) * 15);

    INSERT INTO public.bookings (
        user_id, branch_id, service_id, stylist_id,
        branch_name, branch_address,
        service_name, service_category, service_price, service_duration, service_image,
        stylist_name, stylist_specialization, stylist_image,
        booking_date, booking_time, total_price,
        status, queue_number, queue_position, estimated_wait_minutes, queue_status,
        notes
    ) VALUES (
        v_user_id, v_branch.id, v_service.id, v_stylist.id,
        v_branch.name, v_branch.address,
        v_service.name, v_service.category, v_service.price, v_service.duration, v_service.image,
        v_stylist.name, v_stylist.specialization, v_stylist.image,
        p_booking_date, p_booking_time, v_service.price,
        'active', v_queue_number, v_position, v_wait_minutes, 'waiting',
        COALESCE(p_notes, '')
    )
    RETURNING * INTO v_booking;

    PERFORM public.recalculate_branch_queue(p_branch_id, p_booking_date);

    SELECT * INTO v_booking FROM public.bookings WHERE id = v_booking.id;
    RETURN v_booking;
END;
$$;

-- 3. Update status antrean / reservasi (khusus Admin & Pegawai/Staff)
CREATE OR REPLACE FUNCTION public.update_queue_status(
    p_booking_id uuid,
    p_queue_status text,
    p_status text DEFAULT NULL
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
    v_booking public.bookings%ROWTYPE;
    v_next_status text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    v_role := public.current_user_role();
    IF v_role NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Hanya admin atau pegawai salon yang dapat mengubah status antrean.';
    END IF;

    IF p_queue_status NOT IN ('waiting', 'in_progress', 'ready', 'completed') THEN
        RAISE EXCEPTION 'Status antrean tidak valid: %', p_queue_status;
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reservasi tidak ditemukan.';
    END IF;

    IF v_booking.status = 'cancelled' AND COALESCE(p_status, 'cancelled') <> 'active' THEN
        RAISE EXCEPTION 'Reservasi yang sudah dibatalkan tidak dapat diubah status antreannya.';
    END IF;

    v_next_status := COALESCE(
        p_status,
        CASE WHEN p_queue_status = 'completed' THEN 'completed' ELSE v_booking.status END
    );

    IF v_next_status NOT IN ('active', 'completed', 'cancelled') THEN
        RAISE EXCEPTION 'Status reservasi tidak valid: %', v_next_status;
    END IF;

    UPDATE public.bookings
    SET
        queue_status = p_queue_status,
        status = v_next_status
    WHERE id = p_booking_id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_booking.booking_date);
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    RETURN v_booking;
END;
$$;

-- 4. Batalkan reservasi oleh pemilik (saat waiting) atau admin/staff
CREATE OR REPLACE FUNCTION public.cancel_my_booking(p_booking_id uuid)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid;
    v_role text;
    v_booking public.bookings%ROWTYPE;
BEGIN
    v_user_id := auth.uid();
    v_role := public.current_user_role();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reservasi tidak ditemukan.';
    END IF;

    IF v_booking.user_id <> v_user_id AND v_role NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses untuk membatalkan reservasi ini.';
    END IF;

    IF v_booking.status <> 'active' THEN
        RAISE EXCEPTION 'Hanya reservasi aktif yang dapat dibatalkan.';
    END IF;

    IF v_role NOT IN ('admin', 'staff') AND v_booking.queue_status <> 'waiting' THEN
        RAISE EXCEPTION 'Reservasi yang sudah dipanggil atau check-in hanya dapat dibatalkan oleh petugas salon.';
    END IF;

    UPDATE public.bookings
    SET status = 'cancelled'
    WHERE id = p_booking_id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_booking.booking_date);
    END IF;

    RETURN v_booking;
END;
$$;

-- 5. Reschedule reservasi oleh pemilik (saat waiting) atau admin/staff
CREATE OR REPLACE FUNCTION public.reschedule_my_booking(
    p_booking_id uuid,
    p_new_date date,
    p_new_time text
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid;
    v_role text;
    v_today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
    v_now_time text := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI');
    v_booking public.bookings%ROWTYPE;
    v_old_date date;
    v_seq integer;
    v_new_queue text;
BEGIN
    v_user_id := auth.uid();
    v_role := public.current_user_role();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    IF p_new_date IS NULL OR p_new_date < v_today THEN
        RAISE EXCEPTION 'Tanggal reschedule tidak boleh di masa lalu.';
    END IF;

    IF p_new_time IS NULL OR p_new_time !~ '^\d{2}:\d{2}$' THEN
        RAISE EXCEPTION 'Format jam reservasi tidak valid (gunakan HH:MM).';
    END IF;

    IF p_new_date = v_today AND p_new_time <= v_now_time THEN
        RAISE EXCEPTION 'Jam reschedule % sudah terlewat untuk hari ini.', p_new_time;
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reservasi tidak ditemukan.';
    END IF;

    IF v_booking.user_id <> v_user_id AND v_role NOT IN ('admin', 'staff') THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses untuk menjadwalkan ulang reservasi ini.';
    END IF;

    IF v_booking.status <> 'active' THEN
        RAISE EXCEPTION 'Hanya reservasi aktif yang dapat dijadwalkan ulang.';
    END IF;

    IF v_role NOT IN ('admin', 'staff') AND v_booking.queue_status <> 'waiting' THEN
        RAISE EXCEPTION 'Reservasi yang sudah dipanggil atau check-in hanya dapat dijadwalkan ulang oleh petugas salon.';
    END IF;

    -- Pastikan slot baru tidak diblokir
    IF EXISTS (
        SELECT 1 FROM public.branch_schedules
        WHERE branch_id = v_booking.branch_id
          AND schedule_date = p_new_date
          AND (is_closed_full_day = true OR blocked_time = p_new_time)
          AND (stylist_id IS NULL OR stylist_id = v_booking.stylist_id)
    ) THEN
        RAISE EXCEPTION 'Jadwal yang dipilih sedang tidak tersedia.';
    END IF;

    -- Pastikan slot baru tidak terisi oleh booking aktif lain
    IF EXISTS (
        SELECT 1 FROM public.bookings
        WHERE id <> p_booking_id
          AND branch_id = v_booking.branch_id
          AND stylist_id = v_booking.stylist_id
          AND booking_date = p_new_date
          AND booking_time = p_new_time
          AND status = 'active'
    ) THEN
        RAISE EXCEPTION 'Slot jadwal baru sudah terisi. Silakan pilih jam lain.';
    END IF;

    v_old_date := v_booking.booking_date;
    v_new_queue := v_booking.queue_number;

    IF p_new_date <> v_old_date AND v_booking.branch_id IS NOT NULL THEN
        INSERT INTO public.daily_queue_counters (branch_id, queue_date, last_seq)
        VALUES (v_booking.branch_id, p_new_date, 1)
        ON CONFLICT (branch_id, queue_date)
        DO UPDATE SET last_seq = public.daily_queue_counters.last_seq + 1
        RETURNING last_seq INTO v_seq;
        v_new_queue := 'A-' || lpad(v_seq::text, 3, '0');
    END IF;

    UPDATE public.bookings
    SET
        booking_date = p_new_date,
        booking_time = p_new_time,
        queue_number = v_new_queue,
        queue_status = 'waiting'
    WHERE id = p_booking_id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_old_date);
        IF p_new_date <> v_old_date THEN
            PERFORM public.recalculate_branch_queue(v_booking.branch_id, p_new_date);
        END IF;
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    RETURN v_booking;
END;
$$;

-- ============================================================================
-- Prinsip Least Privilege (Hak Eksekusi Fungsi)
-- ============================================================================
REVOKE ALL ON FUNCTION public.recalculate_branch_queue(uuid, date) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.get_available_slots(uuid, uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.create_booking_atomic(uuid, uuid, uuid, date, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_booking_atomic(uuid, uuid, uuid, date, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.update_queue_status(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_queue_status(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_my_booking(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_booking(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.reschedule_my_booking(uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reschedule_my_booking(uuid, date, text) TO authenticated;
