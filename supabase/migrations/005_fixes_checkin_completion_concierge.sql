-- ============================================================================
-- LAFEYA Migration 005: Permission Audit, Check-in & Treatment Completion,
--                       Owner Role Support & Concierge Messages
-- Jalankan file ini di Supabase SQL Editor setelah 001 - 004.
-- Aman & idempoten: tidak menghapus data atau menonaktifkan RLS.
-- ============================================================================

-- 1. Pastikan role 'owner' juga didukung tanpa mengubah data role yang sudah ada
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'staff', 'admin', 'owner'));

-- 2. Tambahkan kolom pencatatan waktu check-in & selesai treatment (nullable, aman untuk data lama)
ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS checked_in_at timestamptz NULL,
    ADD COLUMN IF NOT EXISTS completed_at timestamptz NULL;

-- 3. Tabel concierge_messages (riwayat pesan Bantuan Concierge ke Admin)
CREATE TABLE IF NOT EXISTS public.concierge_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    customer_name text NOT NULL,
    customer_email text NOT NULL,
    category text NOT NULL,
    subject text NOT NULL,
    message text NOT NULL,
    delivery_status text NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'sent', 'failed')),
    error_detail text DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_concierge_messages_created
    ON public.concierge_messages (created_at DESC);

ALTER TABLE public.concierge_messages ENABLE ROW LEVEL SECURITY;

-- 4. Pastikan seluruh GRANT PostgreSQL sesuai kebutuhan aplikasi & RLS (Least Privilege)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.branches, public.services, public.stylists, public.branch_schedules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches, public.services, public.stylists, public.branch_schedules TO authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT SELECT, INSERT ON public.concierge_messages TO authenticated;

-- 5. Pastikan RLS aktif pada seluruh tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stylists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_queue_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- 6. Trigger prevent_role_self_escalation tetap melindungi role & email
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    caller_role text;
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        IF auth.uid() IS NOT NULL THEN
            SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
            IF COALESCE(caller_role, 'user') NOT IN ('admin', 'owner') THEN
                RAISE EXCEPTION 'Tidak diizinkan mengubah role akun sendiri.';
            END IF;
        END IF;
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email THEN
        IF auth.uid() IS NOT NULL AND current_setting('app.syncing_auth_email', true) IS DISTINCT FROM 'on' THEN
            SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
            IF COALESCE(caller_role, 'user') NOT IN ('admin', 'owner') THEN
                RAISE EXCEPTION 'Perubahan email harus melalui alur verifikasi autentikasi Supabase.';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

-- 7. Perbarui policy RLS agar mendukung 'owner' & menjaga isolasi akses tetap ketat
DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        auth.uid() = id
        OR public.current_user_role() IN ('admin', 'staff', 'owner')
    );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = id
        OR public.current_user_role() IN ('admin', 'owner')
    )
    WITH CHECK (
        auth.uid() = id
        OR public.current_user_role() IN ('admin', 'owner')
    );

DROP POLICY IF EXISTS "bookings_select_own_or_staff" ON public.bookings;
CREATE POLICY "bookings_select_own_or_staff"
    ON public.bookings FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.current_user_role() IN ('admin', 'staff', 'owner')
    );

DROP POLICY IF EXISTS "favorites_select_own" ON public.favorites;
CREATE POLICY "favorites_select_own"
    ON public.favorites FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_insert_own" ON public.favorites;
CREATE POLICY "favorites_insert_own"
    ON public.favorites FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_delete_own" ON public.favorites;
CREATE POLICY "favorites_delete_own"
    ON public.favorites FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "branches_select_public" ON public.branches;
CREATE POLICY "branches_select_public"
    ON public.branches FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "branches_admin_insert" ON public.branches;
CREATE POLICY "branches_admin_insert"
    ON public.branches FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "branches_admin_update" ON public.branches;
CREATE POLICY "branches_admin_update"
    ON public.branches FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'))
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "branches_admin_delete" ON public.branches;
CREATE POLICY "branches_admin_delete"
    ON public.branches FOR DELETE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "services_select_public" ON public.services;
CREATE POLICY "services_select_public"
    ON public.services FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "services_admin_insert" ON public.services;
CREATE POLICY "services_admin_insert"
    ON public.services FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "services_admin_update" ON public.services;
CREATE POLICY "services_admin_update"
    ON public.services FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'))
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "services_admin_delete" ON public.services;
CREATE POLICY "services_admin_delete"
    ON public.services FOR DELETE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "stylists_select_public" ON public.stylists;
CREATE POLICY "stylists_select_public"
    ON public.stylists FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "stylists_admin_insert" ON public.stylists;
CREATE POLICY "stylists_admin_insert"
    ON public.stylists FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "stylists_admin_update" ON public.stylists;
CREATE POLICY "stylists_admin_update"
    ON public.stylists FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'))
    WITH CHECK (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "stylists_admin_delete" ON public.stylists;
CREATE POLICY "stylists_admin_delete"
    ON public.stylists FOR DELETE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'owner'));

DROP POLICY IF EXISTS "branch_schedules_staff_admin_insert" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_insert"
    ON public.branch_schedules FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "branch_schedules_staff_admin_update" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_update"
    ON public.branch_schedules FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'staff', 'owner'))
    WITH CHECK (public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "branch_schedules_staff_admin_delete" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_delete"
    ON public.branch_schedules FOR DELETE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'staff', 'owner'));

DROP POLICY IF EXISTS "concierge_select_own_or_admin" ON public.concierge_messages;
CREATE POLICY "concierge_select_own_or_admin"
    ON public.concierge_messages FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.current_user_role() IN ('admin', 'staff', 'owner')
    );

DROP POLICY IF EXISTS "concierge_insert_own" ON public.concierge_messages;
CREATE POLICY "concierge_insert_own"
    ON public.concierge_messages FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- 8. Perbarui update_queue_status agar mencatat checked_in_at / completed_at & mendukung owner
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
    IF v_role NOT IN ('admin', 'staff', 'owner') THEN
        RAISE EXCEPTION 'Hanya admin, owner, atau pegawai salon yang dapat mengubah status antrean.';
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
        status = v_next_status,
        checked_in_at = CASE
            WHEN p_queue_status = 'ready' AND checked_in_at IS NULL THEN now()
            ELSE checked_in_at
        END,
        completed_at = CASE
            WHEN p_queue_status = 'completed' OR v_next_status = 'completed' THEN COALESCE(completed_at, now())
            ELSE completed_at
        END
    WHERE id = p_booking_id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_booking.booking_date);
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    RETURN v_booking;
END;
$$;

-- 9. RPC Check-in Reservasi (mendukung ID reservasi maupun payload QR Code tiket antrean)
CREATE OR REPLACE FUNCTION public.checkin_booking(
    p_booking_id uuid DEFAULT NULL,
    p_qr_payload text DEFAULT NULL
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
    v_booking public.bookings%ROWTYPE;
    v_trimmed text;
    v_extracted_uuid uuid;
    v_extracted_queue text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    v_role := public.current_user_role();
    IF v_role NOT IN ('admin', 'staff', 'owner') THEN
        RAISE EXCEPTION 'Hanya admin, owner, atau pegawai salon yang dapat melakukan check-in.';
    END IF;

    IF p_booking_id IS NOT NULL THEN
        SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    ELSIF p_qr_payload IS NOT NULL AND TRIM(p_qr_payload) <> '' THEN
        v_trimmed := TRIM(p_qr_payload);

        -- Coba ekstrak UUID dari payload QR (mis. LAFEYA-CHECKIN-A-001-<uuid> atau UUID langsung)
        IF v_trimmed ~* '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})' THEN
            v_extracted_uuid := (regexp_match(v_trimmed, '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', 'i'))[1]::uuid;
            SELECT * INTO v_booking FROM public.bookings WHERE id = v_extracted_uuid;
        ELSIF v_trimmed ~* 'A-\d+' THEN
            v_extracted_queue := upper((regexp_match(v_trimmed, '(A-\d+)', 'i'))[1]);
            SELECT *
            INTO v_booking
            FROM public.bookings
            WHERE upper(queue_number) = v_extracted_queue
              AND status = 'active'
            ORDER BY booking_date DESC, created_at DESC
            LIMIT 1;
        END IF;
    ELSE
        RAISE EXCEPTION 'ID reservasi atau kode QR check-in wajib diisi.';
    END IF;

    IF NOT FOUND OR v_booking.id IS NULL THEN
        RAISE EXCEPTION 'Reservasi tidak ditemukan atau kode QR tidak valid.';
    END IF;

    IF v_booking.status = 'cancelled' THEN
        RAISE EXCEPTION 'Reservasi % sudah dibatalkan dan tidak dapat check-in.', v_booking.queue_number;
    END IF;

    IF v_booking.status = 'completed' OR v_booking.queue_status = 'completed' THEN
        RAISE EXCEPTION 'Reservasi % sudah selesai sebelumnya.', v_booking.queue_number;
    END IF;

    IF v_booking.queue_status = 'ready' THEN
        RAISE EXCEPTION 'Pelanggan dengan nomor antrean % sudah melakukan check-in.', v_booking.queue_number;
    END IF;

    UPDATE public.bookings
    SET
        queue_status = 'ready',
        checked_in_at = COALESCE(checked_in_at, now()),
        estimated_wait_minutes = 0
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_booking.booking_date);
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = v_booking.id;
    RETURN v_booking;
END;
$$;

-- 10. RPC Selesaikan Treatment (terpisah dari Check-in, khusus admin/staff/owner)
CREATE OR REPLACE FUNCTION public.complete_booking_treatment(
    p_booking_id uuid
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
    v_booking public.bookings%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Autentikasi diperlukan.';
    END IF;

    v_role := public.current_user_role();
    IF v_role NOT IN ('admin', 'staff', 'owner') THEN
        RAISE EXCEPTION 'Hanya admin, owner, atau pegawai salon yang dapat menyelesaikan treatment.';
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reservasi tidak ditemukan.';
    END IF;

    IF v_booking.status = 'cancelled' THEN
        RAISE EXCEPTION 'Reservasi yang sudah dibatalkan tidak dapat diselesaikan.';
    END IF;

    IF v_booking.status = 'completed' OR v_booking.queue_status = 'completed' THEN
        RAISE EXCEPTION 'Treatment untuk reservasi % sudah ditandai selesai.', v_booking.queue_number;
    END IF;

    IF v_booking.queue_status <> 'ready' THEN
        RAISE EXCEPTION 'Pelanggan harus melakukan Check-in terlebih dahulu sebelum treatment dapat diselesaikan.';
    END IF;

    UPDATE public.bookings
    SET
        queue_status = 'completed',
        status = 'completed',
        completed_at = COALESCE(completed_at, now()),
        estimated_wait_minutes = 0
    WHERE id = p_booking_id
    RETURNING * INTO v_booking;

    IF v_booking.branch_id IS NOT NULL THEN
        PERFORM public.recalculate_branch_queue(v_booking.branch_id, v_booking.booking_date);
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id;
    RETURN v_booking;
END;
$$;

-- 11. Hak eksekusi fungsi RPC
REVOKE ALL ON FUNCTION public.update_queue_status(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_queue_status(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.checkin_booking(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkin_booking(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.complete_booking_treatment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_booking_treatment(uuid) TO authenticated;
