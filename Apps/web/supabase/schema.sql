-- ============================================================================
-- BINUS @Malang GOR — Supabase PostgreSQL Production Schema
-- 100% aligned with PRD Section 5 & Apps/backend/migrations/postgres_schema.sql
-- Includes Atomic Anti-Double-Booking Partial Unique Indexes + Realtime Sync
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (5 BINUS Actors)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier VARCHAR(120) UNIQUE NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('student', 'lecturer', 'staff', 'admin', 'facility_manager')),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Sports Facilities (4 Core Modes at GOR BINUS @Malang)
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

-- 3. Bookings (Hourly 06:00–19:00 WIB)
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code VARCHAR(32) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    facility_id VARCHAR(64) NOT NULL REFERENCES public.sports_facilities(id) ON DELETE CASCADE,
    booking_date DATE NOT NULL,
    slot_hour SMALLINT NOT NULL CHECK (slot_hour >= 6 AND slot_hour <= 18),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'completed', 'expired')),
    sparring_open BOOLEAN NOT NULL DEFAULT FALSE,
    sparring_note TEXT,
    cheers_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cancelled_at TIMESTAMPTZ
);

-- ATOMIC RULE 1: One facility cannot be double-booked on the same date & hour
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_facility_slot
ON public.bookings (facility_id, booking_date, slot_hour)
WHERE status = 'active';

-- ATOMIC RULE 2: One user can only hold 1 active facility per date & hour
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_user_slot
ON public.bookings (user_id, booking_date, slot_hour)
WHERE status = 'active';

-- 4. Schedule Overrides (Maintenance Windows)
CREATE TABLE IF NOT EXISTS public.schedule_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    facility_id VARCHAR(64) NOT NULL REFERENCES public.sports_facilities(id) ON DELETE CASCADE,
    override_date DATE NOT NULL,
    slot_hour SMALLINT CHECK (slot_hour IS NULL OR (slot_hour >= 6 AND slot_hour <= 18)),
    reason TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Reports Archive
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(16) NOT NULL CHECK (report_type IN ('daily', 'monthly')),
    period_key VARCHAR(16) NOT NULL,
    summary_payload JSONB NOT NULL,
    generated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Interactive Audience Pulse / Live Reactions
CREATE TABLE IF NOT EXISTS public.audience_pulses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_name VARCHAR(120) NOT NULL,
    author_role VARCHAR(32) NOT NULL DEFAULT 'student',
    sport_type VARCHAR(32) NOT NULL,
    message TEXT NOT NULL,
    cheers INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (permissive demo policies — tighten with Supabase Auth in prod)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audience_pulses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_users" ON public.users;
CREATE POLICY "public_read_users" ON public.users FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_all_facilities" ON public.sports_facilities;
CREATE POLICY "public_all_facilities" ON public.sports_facilities FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_bookings" ON public.bookings;
CREATE POLICY "public_all_bookings" ON public.bookings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_overrides" ON public.schedule_overrides;
CREATE POLICY "public_all_overrides" ON public.schedule_overrides FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_reports" ON public.reports;
CREATE POLICY "public_all_reports" ON public.reports FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_all_pulses" ON public.audience_pulses;
CREATE POLICY "public_all_pulses" ON public.audience_pulses FOR ALL USING (true) WITH CHECK (true);

-- Enable Supabase Realtime for live slot & pulse updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sports_facilities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.schedule_overrides;
ALTER PUBLICATION supabase_realtime ADD TABLE public.audience_pulses;

-- ============================================================================
-- Seed Data: 5 BINUS @Malang Demo Actors & 4 GOR Facilities
-- ============================================================================
INSERT INTO public.users (id, identifier, email, full_name, password_hash, role, status) VALUES
  ('11111111-1111-4111-8111-111111111101', '2702248190', 'christian.immanuel@binus.ac.id', 'Christian Immanuel', 'demo:binus2026', 'student', 'active'),
  ('11111111-1111-4111-8111-111111111102', 'D5192', 'hendra.wijaya@binus.ac.id', 'Dr. Hendra Wijaya', 'demo:binus2026', 'lecturer', 'active'),
  ('11111111-1111-4111-8111-111111111103', 'S1048', 'rina.kusuma@binus.ac.id', 'Rina Kusuma', 'demo:binus2026', 'staff', 'active'),
  ('11111111-1111-4111-8111-111111111104', 'ADM-01', 'gor.admin@binus.ac.id', 'Admin GOR BINUS', 'demo:binus2026', 'admin', 'active'),
  ('11111111-1111-4111-8111-111111111105', 'MGR-01', 'facility.mgr@binus.ac.id', 'Facility Manager', 'demo:binus2026', 'facility_manager', 'active')
ON CONFLICT (identifier) DO NOTHING;

INSERT INTO public.sports_facilities (id, name, sport_type, location, status, open_hour, close_hour) VALUES
  ('gor-basketball', 'Lapangan Basket Utama', 'basketball', 'GOR Serbaguna BINUS @Malang · Zona A', 'active', 6, 19),
  ('gor-futsal', 'Lapangan Futsal Indoor', 'futsal', 'GOR Serbaguna BINUS @Malang · Zona B', 'active', 6, 19),
  ('gor-volleyball', 'Lapangan Voli Standar', 'volleyball', 'GOR Serbaguna BINUS @Malang · Zona C', 'active', 6, 19),
  ('gor-badminton', 'Lapangan Bulu Tangkis', 'badminton', 'GOR Serbaguna BINUS @Malang · Zona D', 'active', 6, 19)
ON CONFLICT (id) DO NOTHING;
