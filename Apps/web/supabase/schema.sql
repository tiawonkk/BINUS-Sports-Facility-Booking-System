-- ============================================================================
-- BINUS @Malang GOR — Production PostgreSQL Schema (v2: Single Multipurpose Court)
-- Aligned with live Supabase project: BINUS-GOR-Booking
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier VARCHAR(120) UNIQUE NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('booker', 'gor_verifier', 'student', 'lecturer', 'staff', 'admin', 'facility_manager')),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    department VARCHAR(160),
    phone VARCHAR(32),
    profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sports_facilities (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    sport_type VARCHAR(32) NOT NULL CHECK (sport_type IN ('basketball', 'futsal', 'volleyball', 'badminton', 'other')),
    location VARCHAR(160) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'inactive')),
    maintenance_note TEXT,
    open_hour SMALLINT NOT NULL DEFAULT 6 CHECK (open_hour >= 0 AND open_hour <= 23),
    close_hour SMALLINT NOT NULL DEFAULT 19 CHECK (close_hour > open_hour AND close_hour <= 24),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code VARCHAR(32) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    facility_id VARCHAR(64) NOT NULL REFERENCES public.sports_facilities(id) ON DELETE CASCADE,
    sport_mode VARCHAR(32) NOT NULL DEFAULT 'basketball' CHECK (sport_mode IN ('basketball', 'futsal', 'volleyball', 'badminton')),
    booking_date DATE NOT NULL,
    slot_hour SMALLINT NOT NULL CHECK (slot_hour >= 6 AND slot_hour <= 18),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'checked_in', 'completed', 'cancelled', 'expired')),
    checked_in_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    verified_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cancelled_at TIMESTAMPTZ
);

-- Atomic anti-double-booking on the single multipurpose court
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_facility_slot
ON public.bookings (facility_id, booking_date, slot_hour)
WHERE status IN ('active', 'checked_in');

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_user_slot
ON public.bookings (user_id, booking_date, slot_hour)
WHERE status IN ('active', 'checked_in');

CREATE TABLE IF NOT EXISTS public.schedule_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    facility_id VARCHAR(64) NOT NULL REFERENCES public.sports_facilities(id) ON DELETE CASCADE,
    override_date DATE NOT NULL,
    slot_hour SMALLINT CHECK (slot_hour IS NULL OR (slot_hour >= 6 AND slot_hour <= 18)),
    reason TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "public_all_users" ON public.users FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "public_all_facilities" ON public.sports_facilities FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "public_all_bookings" ON public.bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "public_all_overrides" ON public.schedule_overrides FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO public.sports_facilities (id, name, sport_type, location, status, open_hour, close_hour) VALUES
  ('gor-serbaguna', 'Lapangan Serbaguna GOR BINUS @Malang', 'other', 'Gedung Olahraga Serbaguna · Kampus BINUS @Malang', 'active', 6, 19)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.users (id, identifier, email, full_name, password_hash, role, status, department, phone, profile_completed) VALUES
  ('22222222-2222-4222-8222-222222222201', 'GOR-VERIFIER-01', 'petugas.gor@binus.ac.id', 'Petugas Lapangan GOR', 'gorbinus2026', 'gor_verifier', 'active', 'Operasional GOR BINUS @Malang', '0341-3036969', true),
  ('33333333-3333-4333-8333-333333333301', '2702248190', 'mahasiswa@binus.ac.id', 'Mahasiswa BINUS', 'binus2026', 'booker', 'active', 'Computer Science · BINUS @Malang', '081234567890', true)
ON CONFLICT (email) DO NOTHING;
