-- Production PostgreSQL Schema — BINUS @Malang Sports Facility Booking System
-- 100% aligned with PRD Section 5 & Task 4b Class Diagram

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    identifier VARCHAR(120) UNIQUE NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('student', 'lecturer', 'staff', 'admin', 'facility_manager')),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sports_facilities (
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

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY,
    booking_code VARCHAR(32) UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id),
    facility_id VARCHAR(64) NOT NULL REFERENCES sports_facilities(id),
    booking_date DATE NOT NULL,
    slot_hour SMALLINT NOT NULL CHECK (slot_hour >= 6 AND slot_hour <= 18),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'completed', 'expired')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    cancelled_at TIMESTAMPTZ
);

-- Rule 1: One facility cannot be booked by more than one user on the same date & hour
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_facility_slot
ON bookings (facility_id, booking_date, slot_hour)
WHERE status = 'active';

-- Rule 2: One user can only book one facility on the same date & hour
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_user_slot
ON bookings (user_id, booking_date, slot_hour)
WHERE status = 'active';

CREATE TABLE IF NOT EXISTS schedule_overrides (
    id UUID PRIMARY KEY,
    facility_id VARCHAR(64) NOT NULL REFERENCES sports_facilities(id),
    override_date DATE NOT NULL,
    slot_hour SMALLINT CHECK (slot_hour IS NULL OR (slot_hour >= 6 AND slot_hour <= 18)),
    reason TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY,
    report_type VARCHAR(16) NOT NULL CHECK (report_type IN ('daily', 'monthly')),
    period_key VARCHAR(16) NOT NULL,
    summary_payload JSONB NOT NULL,
    generated_by UUID NOT NULL REFERENCES users(id),
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
