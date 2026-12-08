-- ============================================================================
-- LAFEYA Migration 002: Grants, Row Level Security (RLS), Storage & Realtime
-- Jalankan file ini setelah 001_initial_schema.sql.
-- ============================================================================

-- Grant eksplisit level schema & tabel (diperlukan agar PostgREST/RLS bisa
-- mengevaluasi policy tanpa error 42501: permission denied for table ...)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.branches, public.services, public.stylists, public.branch_schedules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches, public.services, public.stylists, public.branch_schedules TO authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;

-- Helper function role pengguna saat ini (SECURITY DEFINER agar bebas rekursi RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(
        (SELECT role FROM public.profiles WHERE id = auth.uid()),
        'anon'
    );
$$;

-- Aktifkan RLS pada semua tabel
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stylists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_queue_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Policies: profiles
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        auth.uid() = id
        OR public.current_user_role() IN ('admin', 'staff')
    );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = id
        OR public.current_user_role() = 'admin'
    )
    WITH CHECK (
        auth.uid() = id
        OR public.current_user_role() = 'admin'
    );

-- ============================================================================
-- Policies: branches, services, stylists (Publik baca aktif; Admin kelola)
-- ============================================================================
DROP POLICY IF EXISTS "branches_select_public" ON public.branches;
CREATE POLICY "branches_select_public"
    ON public.branches FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "branches_admin_insert" ON public.branches;
CREATE POLICY "branches_admin_insert"
    ON public.branches FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "branches_admin_update" ON public.branches;
CREATE POLICY "branches_admin_update"
    ON public.branches FOR UPDATE
    TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "branches_admin_delete" ON public.branches;
CREATE POLICY "branches_admin_delete"
    ON public.branches FOR DELETE
    TO authenticated
    USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "services_select_public" ON public.services;
CREATE POLICY "services_select_public"
    ON public.services FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "services_admin_insert" ON public.services;
CREATE POLICY "services_admin_insert"
    ON public.services FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "services_admin_update" ON public.services;
CREATE POLICY "services_admin_update"
    ON public.services FOR UPDATE
    TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "services_admin_delete" ON public.services;
CREATE POLICY "services_admin_delete"
    ON public.services FOR DELETE
    TO authenticated
    USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "stylists_select_public" ON public.stylists;
CREATE POLICY "stylists_select_public"
    ON public.stylists FOR SELECT
    TO anon, authenticated
    USING (is_active = true OR public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "stylists_admin_insert" ON public.stylists;
CREATE POLICY "stylists_admin_insert"
    ON public.stylists FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "stylists_admin_update" ON public.stylists;
CREATE POLICY "stylists_admin_update"
    ON public.stylists FOR UPDATE
    TO authenticated
    USING (public.current_user_role() = 'admin')
    WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "stylists_admin_delete" ON public.stylists;
CREATE POLICY "stylists_admin_delete"
    ON public.stylists FOR DELETE
    TO authenticated
    USING (public.current_user_role() = 'admin');

-- ============================================================================
-- Policies: branch_schedules (Publik baca untuk kalender; Admin & Staff kelola)
-- ============================================================================
DROP POLICY IF EXISTS "branch_schedules_select_public" ON public.branch_schedules;
CREATE POLICY "branch_schedules_select_public"
    ON public.branch_schedules FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "branch_schedules_staff_admin_insert" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_insert"
    ON public.branch_schedules FOR INSERT
    TO authenticated
    WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "branch_schedules_staff_admin_update" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_update"
    ON public.branch_schedules FOR UPDATE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'staff'))
    WITH CHECK (public.current_user_role() IN ('admin', 'staff'));

DROP POLICY IF EXISTS "branch_schedules_staff_admin_delete" ON public.branch_schedules;
CREATE POLICY "branch_schedules_staff_admin_delete"
    ON public.branch_schedules FOR DELETE
    TO authenticated
    USING (public.current_user_role() IN ('admin', 'staff'));

-- ============================================================================
-- Policies: bookings
-- Catatan keamanan: INSERT/UPDATE/CANCEL/RESCHEDULE dilakukan melalui fungsi RPC
-- tervalidasi (SECURITY DEFINER) agar harga, slot, status, dan posisi antrean
-- selalu konsisten dan terlindungi.
-- ============================================================================
DROP POLICY IF EXISTS "bookings_select_own_or_staff" ON public.bookings;
CREATE POLICY "bookings_select_own_or_staff"
    ON public.bookings FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.current_user_role() IN ('admin', 'staff')
    );

-- Hapus policy UPDATE langsung agar seluruh perubahan status melalui update_queue_status()
DROP POLICY IF EXISTS "bookings_update_staff_admin" ON public.bookings;

-- ============================================================================
-- Policies: favorites (Milik user sendiri)
-- ============================================================================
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

-- ============================================================================
-- Supabase Storage Buckets & Policies (JPEG, PNG, WebP maks 5 MB)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    ('salon-media', 'salon-media', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]),
    ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- salon-media: publik baca, admin/staff upload & hapus
DROP POLICY IF EXISTS "salon_media_public_read" ON storage.objects;
CREATE POLICY "salon_media_public_read"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'salon-media');

DROP POLICY IF EXISTS "salon_media_admin_insert" ON storage.objects;
CREATE POLICY "salon_media_admin_insert"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'salon-media'
        AND public.current_user_role() IN ('admin', 'staff')
    );

DROP POLICY IF EXISTS "salon_media_admin_update" ON storage.objects;
CREATE POLICY "salon_media_admin_update"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'salon-media'
        AND public.current_user_role() IN ('admin', 'staff')
    )
    WITH CHECK (
        bucket_id = 'salon-media'
        AND public.current_user_role() IN ('admin', 'staff')
    );

DROP POLICY IF EXISTS "salon_media_admin_delete" ON storage.objects;
CREATE POLICY "salon_media_admin_delete"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'salon-media'
        AND public.current_user_role() IN ('admin', 'staff')
    );

-- avatars: publik baca, user kelola folder miliknya sendiri (<uid>/*)
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_own_insert" ON storage.objects;
CREATE POLICY "avatars_own_insert"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "avatars_own_update" ON storage.objects;
CREATE POLICY "avatars_own_update"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "avatars_own_delete" ON storage.objects;
CREATE POLICY "avatars_own_delete"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- ============================================================================
-- Realtime Publication untuk sinkronisasi tiket antrean Web & Flutter
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'bookings'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
    END IF;
END $$;
