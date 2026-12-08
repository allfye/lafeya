-- ============================================================================
-- LAFEYA Migration 001: Initial PostgreSQL Schema, Relations, Indexes & Triggers
-- Jalankan file ini pertama di Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Helper trigger function untuk auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- 2. Tabel profiles (1:1 dengan auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email text,
    full_name text,
    phone text,
    avatar_url text,
    role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'staff', 'admin')),
    notification_prefs jsonb NOT NULL DEFAULT '{"reservation": true, "queue": true, "promo": false}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Tabel branches (Cabang salon)
CREATE TABLE IF NOT EXISTS public.branches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    address text NOT NULL,
    distance text DEFAULT '',
    image text DEFAULT '',
    phone text DEFAULT '',
    hours text DEFAULT '09:00 - 21:00',
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Tabel services (Katalog layanan salon)
CREATE TABLE IF NOT EXISTS public.services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    category text NOT NULL,
    description text DEFAULT '',
    price integer NOT NULL CHECK (price >= 0),
    duration integer NOT NULL CHECK (duration > 0),
    image text DEFAULT '',
    rating numeric(2,1) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
    best_seller boolean NOT NULL DEFAULT false,
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Tabel stylists (Stylist & terapis)
CREATE TABLE IF NOT EXISTS public.stylists (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id uuid NULL REFERENCES public.branches(id) ON DELETE SET NULL,
    name text NOT NULL,
    specialization text NOT NULL,
    image text DEFAULT '',
    rating numeric(2,1) NOT NULL DEFAULT 4.8 CHECK (rating >= 0 AND rating <= 5),
    reviews integer NOT NULL DEFAULT 0 CHECK (reviews >= 0),
    categories text[] NOT NULL DEFAULT '{}',
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Tabel branch_schedules (Jadwal tutup / blokir slot per cabang atau stylist)
CREATE TABLE IF NOT EXISTS public.branch_schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
    stylist_id uuid NULL REFERENCES public.stylists(id) ON DELETE CASCADE,
    schedule_date date NOT NULL,
    blocked_time text NULL,
    is_closed_full_day boolean NOT NULL DEFAULT false,
    reason text DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT chk_schedule_block CHECK (is_closed_full_day = true OR blocked_time IS NOT NULL)
);

-- 7. Tabel bookings (Reservasi & tiket antrean)
CREATE TABLE IF NOT EXISTS public.bookings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    branch_id uuid NULL REFERENCES public.branches(id) ON DELETE SET NULL,
    service_id uuid NULL REFERENCES public.services(id) ON DELETE SET NULL,
    stylist_id uuid NULL REFERENCES public.stylists(id) ON DELETE SET NULL,

    -- Snapshot data saat reservasi agar riwayat perawatan tetap utuh
    branch_name text NOT NULL,
    branch_address text DEFAULT '',
    service_name text NOT NULL,
    service_category text DEFAULT '',
    service_price integer NOT NULL CHECK (service_price >= 0),
    service_duration integer NOT NULL DEFAULT 60 CHECK (service_duration > 0),
    service_image text DEFAULT '',
    stylist_name text NOT NULL,
    stylist_specialization text DEFAULT '',
    stylist_image text DEFAULT '',

    booking_date date NOT NULL,
    booking_time text NOT NULL,
    total_price integer NOT NULL CHECK (total_price >= 0),

    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    queue_number text NOT NULL,
    queue_position integer NOT NULL DEFAULT 1 CHECK (queue_position >= 1),
    estimated_wait_minutes integer NOT NULL DEFAULT 0 CHECK (estimated_wait_minutes >= 0),
    queue_status text NOT NULL DEFAULT 'waiting' CHECK (queue_status IN ('waiting', 'in_progress', 'ready', 'completed')),
    notes text DEFAULT '',

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Tabel daily_queue_counters (Penghitung nomor antrean atomik anti-duplikat)
CREATE TABLE IF NOT EXISTS public.daily_queue_counters (
    branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
    queue_date date NOT NULL,
    last_seq integer NOT NULL DEFAULT 0 CHECK (last_seq >= 0),
    PRIMARY KEY (branch_id, queue_date)
);

-- 9. Tabel favorites (Layanan favorit pengguna lintas Web & Flutter)
CREATE TABLE IF NOT EXISTS public.favorites (
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, service_id)
);

-- ============================================================================
-- Indexes & Constraints Anti-Konflik
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_services_active_sort
    ON public.services (is_active, sort_order DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_services_category
    ON public.services (category);

CREATE INDEX IF NOT EXISTS idx_stylists_branch
    ON public.stylists (branch_id);

CREATE INDEX IF NOT EXISTS idx_stylists_categories_gin
    ON public.stylists USING GIN (categories);

CREATE INDEX IF NOT EXISTS idx_branch_schedules_lookup
    ON public.branch_schedules (branch_id, schedule_date);

CREATE INDEX IF NOT EXISTS idx_bookings_user_created
    ON public.bookings (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_branch_date_status
    ON public.bookings (branch_id, booking_date, status, queue_status);

-- Mencegah double-booking untuk cabang, stylist, tanggal, dan jam yang sama saat status active
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_booking_slot
    ON public.bookings (branch_id, stylist_id, booking_date, booking_time)
    WHERE status = 'active' AND branch_id IS NOT NULL AND stylist_id IS NOT NULL;

-- Menjamin nomor antrean unik per cabang per hari
CREATE UNIQUE INDEX IF NOT EXISTS uq_booking_queue_per_branch_day
    ON public.bookings (branch_id, booking_date, queue_number)
    WHERE branch_id IS NOT NULL;

-- ============================================================================
-- Triggers
-- ============================================================================

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_branches_updated_at ON public.branches;
CREATE TRIGGER trg_branches_updated_at
    BEFORE UPDATE ON public.branches
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_services_updated_at ON public.services;
CREATE TRIGGER trg_services_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_stylists_updated_at ON public.stylists;
CREATE TRIGGER trg_stylists_updated_at
    BEFORE UPDATE ON public.stylists
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_branch_schedules_updated_at ON public.branch_schedules;
CREATE TRIGGER trg_branch_schedules_updated_at
    BEFORE UPDATE ON public.branch_schedules
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
    BEFORE UPDATE ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Otomatis buat baris di public.profiles saat user baru daftar di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(
            NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
            split_part(COALESCE(NEW.email, ''), '@', 1)
        ),
        COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''),
        'user'
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sinkronkan perubahan email dari auth.users ke public.profiles (alur resmi Supabase Auth)
CREATE OR REPLACE FUNCTION public.sync_user_email_from_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.email IS DISTINCT FROM OLD.email THEN
        PERFORM set_config('app.syncing_auth_email', 'on', true);
        UPDATE public.profiles
        SET email = NEW.email
        WHERE id = NEW.id;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
    AFTER UPDATE OF email ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.sync_user_email_from_auth();

-- Cegah non-admin mengubah kolom role atau memalsukan email profil langsung lewat REST API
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
        -- Izinkan perubahan via SQL Editor / service_role (auth.uid() IS NULL) atau oleh admin
        IF auth.uid() IS NOT NULL THEN
            SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
            IF COALESCE(caller_role, 'user') <> 'admin' THEN
                RAISE EXCEPTION 'Tidak diizinkan mengubah role akun sendiri.';
            END IF;
        END IF;
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email THEN
        IF auth.uid() IS NOT NULL AND current_setting('app.syncing_auth_email', true) IS DISTINCT FROM 'on' THEN
            SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
            IF COALESCE(caller_role, 'user') <> 'admin' THEN
                RAISE EXCEPTION 'Perubahan email harus melalui alur verifikasi autentikasi Supabase.';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_self_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_self_escalation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Backfill aman untuk akun yang sudah ada di auth.users sebelum migration dijalankan
INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
SELECT
    u.id,
    u.email,
    COALESCE(
        NULLIF(TRIM(u.raw_user_meta_data ->> 'full_name'), ''),
        NULLIF(TRIM(u.raw_user_meta_data ->> 'name'), ''),
        split_part(COALESCE(u.email, ''), '@', 1)
    ),
    COALESCE(u.raw_user_meta_data ->> 'avatar_url', ''),
    'user'
FROM auth.users u
ON CONFLICT (id) DO NOTHING;
