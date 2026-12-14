use std::sync::{Arc, Mutex};

use argon2::{
    password_hash::{PasswordHasher, SaltString},
    Argon2,
};
use chrono::Utc;
use rusqlite::{params, Connection};
use uuid::Uuid;

pub type SharedDb = Arc<Mutex<Connection>>;

pub fn init_db(path: &str) -> Result<SharedDb, rusqlite::Error> {
    let conn = if path == ":memory:" {
        Connection::open_in_memory()?
    } else {
        Connection::open(path)?
    };

    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")?;

    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            identifier TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('student', 'lecturer', 'staff', 'admin', 'facility_manager')),
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
            phone TEXT,
            department TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            role TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sports_facilities (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            sport_type TEXT NOT NULL CHECK (sport_type IN ('basketball', 'futsal', 'volleyball', 'badminton', 'other')),
            location TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'inactive')),
            maintenance_note TEXT,
            open_hour INTEGER NOT NULL DEFAULT 6 CHECK (open_hour >= 0 AND open_hour <= 23),
            close_hour INTEGER NOT NULL DEFAULT 19 CHECK (close_hour > open_hour AND close_hour <= 24),
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bookings (
            id TEXT PRIMARY KEY,
            booking_code TEXT UNIQUE NOT NULL,
            user_id TEXT NOT NULL REFERENCES users(id),
            facility_id TEXT NOT NULL REFERENCES sports_facilities(id),
            booking_date TEXT NOT NULL,
            slot_hour INTEGER NOT NULL CHECK (slot_hour >= 6 AND slot_hour <= 18),
            status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'completed', 'expired')),
            notes TEXT,
            checked_in_at TEXT,
            created_at TEXT NOT NULL,
            cancelled_at TEXT
        );

        CREATE UNIQUE INDEX IF NOT EXISTS uq_active_facility_slot
        ON bookings (facility_id, booking_date, slot_hour)
        WHERE status = 'active';

        CREATE UNIQUE INDEX IF NOT EXISTS uq_active_user_slot
        ON bookings (user_id, booking_date, slot_hour)
        WHERE status = 'active';

        CREATE TABLE IF NOT EXISTS schedule_overrides (
            id TEXT PRIMARY KEY,
            facility_id TEXT NOT NULL REFERENCES sports_facilities(id),
            override_date TEXT NOT NULL,
            slot_hour INTEGER CHECK (slot_hour IS NULL OR (slot_hour >= 6 AND slot_hour <= 18)),
            reason TEXT NOT NULL,
            created_by TEXT NOT NULL REFERENCES users(id),
            created_at TEXT NOT NULL
        );
        "#,
    )?;

    // Idempotent additive migrations for existing local SQLite databases
    ensure_column(&conn, "users", "phone", "TEXT")?;
    ensure_column(&conn, "users", "department", "TEXT")?;
    ensure_column(&conn, "bookings", "notes", "TEXT")?;
    ensure_column(&conn, "bookings", "checked_in_at", "TEXT")?;

    seed_if_empty(&conn)?;
    if path != ":memory:" {
        ensure_today_demo_seed(&conn)?;
    }
    Ok(Arc::new(Mutex::new(conn)))
}

fn ensure_column(
    conn: &Connection,
    table: &str,
    column: &str,
    col_type: &str,
) -> Result<(), rusqlite::Error> {
    let mut stmt = conn.prepare(&format!("PRAGMA table_info({table})"))?;
    let existing: Vec<String> = stmt
        .query_map([], |r| r.get::<_, String>(1))?
        .collect::<Result<Vec<_>, _>>()?;
    if !existing.iter().any(|c| c == column) {
        conn.execute(
            &format!("ALTER TABLE {table} ADD COLUMN {column} {col_type}"),
            [],
        )?;
    }
    Ok(())
}

pub fn hash_password(raw: &str) -> String {
    let salt_bytes = *Uuid::new_v4().as_bytes();
    let salt = SaltString::encode_b64(&salt_bytes).expect("valid salt");
    Argon2::default()
        .hash_password(raw.as_bytes(), &salt)
        .expect("argon2 hash failed")
        .to_string()
}

fn seed_if_empty(conn: &Connection) -> Result<(), rusqlite::Error> {
    let user_count: i64 = conn.query_row("SELECT COUNT(*) FROM users", [], |r| r.get(0))?;
    if user_count == 0 {
        let now = Utc::now().to_rfc3339();
        let demo_hash = hash_password("binus2026");

        let users = [
            (
                "u-student-1",
                "2702248190",
                "christian.immanuel@binus.ac.id",
                "Christian Immanuel",
                "student",
                "0812-3456-7890",
                "Computer Science · BINUS @Malang",
            ),
            (
                "u-student-2",
                "2702291042",
                "andi.pratama@binus.ac.id",
                "Andi Pratama",
                "student",
                "0813-2244-5566",
                "Visual Communication Design",
            ),
            (
                "u-lecturer-1",
                "D5192",
                "hendra.wijaya@binus.ac.id",
                "Dr. Hendra Wijaya",
                "lecturer",
                "0811-9087-1122",
                "School of Computer Science",
            ),
            (
                "u-staff-1",
                "S1048",
                "rina.kusuma@binus.ac.id",
                "Rina Kusuma",
                "staff",
                "0812-8899-0011",
                "Student Services Center",
            ),
            (
                "u-admin-1",
                "ADM-01",
                "gor.admin@binus.ac.id",
                "Budi Santoso",
                "admin",
                "0812-7700-3344",
                "Pengelola GOR & Sarana Olahraga",
            ),
            (
                "u-manager-1",
                "MGR-01",
                "facility.mgr@binus.ac.id",
                "Dewi Pratama",
                "facility_manager",
                "0811-5566-7788",
                "Campus Operations & Facilities",
            ),
        ];

        for (id, identifier, email, full_name, role, phone, department) in users {
            conn.execute(
                "INSERT INTO users (id, identifier, email, full_name, password_hash, role, status, phone, department, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', ?7, ?8, ?9)",
                params![id, identifier, email, full_name, demo_hash, role, phone, department, now],
            )?;
        }
    }

    let fac_count: i64 =
        conn.query_row("SELECT COUNT(*) FROM sports_facilities", [], |r| r.get(0))?;
    if fac_count == 0 {
        let now = Utc::now().to_rfc3339();
        let facilities = [
            (
                "f-basket",
                "Lapangan Basket",
                "basketball",
                "GOR Utama · Zona A",
                "active",
                None::<&str>,
            ),
            (
                "f-futsal",
                "Lapangan Futsal",
                "futsal",
                "GOR Utama · Zona B",
                "active",
                None::<&str>,
            ),
            (
                "f-voli",
                "Lapangan Voli",
                "volleyball",
                "GOR Sayap Timur",
                "active",
                None::<&str>,
            ),
            (
                "f-badminton",
                "Lapangan Bulu Tangkis",
                "badminton",
                "Hall Serbaguna Lt. 2",
                "active",
                None::<&str>,
            ),
        ];

        for (id, name, sport_type, location, status, note) in facilities {
            conn.execute(
                "INSERT INTO sports_facilities (id, name, sport_type, location, status, maintenance_note, open_hour, close_hour, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, 6, 19, ?7)",
                params![id, name, sport_type, location, status, note, now],
            )?;
        }

        let wib_now = Utc::now() + chrono::Duration::hours(7);
        let today = wib_now.format("%Y-%m-%d").to_string();
        let tomorrow = (wib_now + chrono::Duration::days(1))
            .format("%Y-%m-%d")
            .to_string();
        let past_day = (wib_now - chrono::Duration::days(2))
            .format("%Y-%m-%d")
            .to_string();
        let cancel_day = (wib_now - chrono::Duration::days(4))
            .format("%Y-%m-%d")
            .to_string();

        // Seed today's realistic bookings so Beranda shows 9/13 available + active pass out of the box
        for (idx, (uid, hr, note)) in [
            ("u-student-2", 7_i64, "Latihan pagi UKM"),
            ("u-lecturer-1", 8_i64, "Olahraga pagi dosen"),
            ("u-staff-1", 12_i64, "Sesi siang staf"),
            ("u-student-1", 16_i64, "Latihan Basket sore"),
        ]
        .into_iter()
        .enumerate()
        {
            conn.execute(
                "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at)
                 VALUES (?1, ?2, ?3, 'f-basket', ?4, ?5, 'active', ?6, ?7)",
                params![
                    Uuid::new_v4().to_string(),
                    format!("BNS-{}-01{}", today.replace('-', ""), idx + 6),
                    uid,
                    today,
                    hr,
                    note,
                    now
                ],
            )?;
        }

        conn.execute(
            "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at)
             VALUES (?1, ?2, 'u-student-1', 'f-basket', ?3, 10, 'active', 'Latihan rutin UKM Basket', ?4)",
            params![
                Uuid::new_v4().to_string(),
                format!("BNS-{}-101", tomorrow.replace('-', "")),
                tomorrow,
                now
            ],
        )?;

        conn.execute(
            "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at)
             VALUES (?1, ?2, 'u-student-2', 'f-futsal', ?3, 16, 'active', 'Sparring antar angkatan', ?4)",
            params![
                Uuid::new_v4().to_string(),
                format!("BNS-{}-102", tomorrow.replace('-', "")),
                tomorrow,
                now
            ],
        )?;

        // Seed realistic history records so Riwayat & Profil stats look rich out of the box
        conn.execute(
            "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, checked_in_at, created_at)
             VALUES (?1, ?2, 'u-student-1', 'f-futsal', ?3, 15, 'completed', 'Fun futsal kelas CS', ?4, ?4)",
            params![
                Uuid::new_v4().to_string(),
                format!("BNS-{}-098", past_day.replace('-', "")),
                past_day,
                now
            ],
        )?;

        conn.execute(
            "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at, cancelled_at)
             VALUES (?1, ?2, 'u-student-1', 'f-voli', ?3, 9, 'cancelled', 'Bentrok jadwal kuliah', ?4, ?4)",
            params![
                Uuid::new_v4().to_string(),
                format!("BNS-{}-095", cancel_day.replace('-', "")),
                cancel_day,
                now
            ],
        )?;
    }

    Ok(())
}

fn ensure_today_demo_seed(conn: &Connection) -> Result<(), rusqlite::Error> {
    let wib_now = Utc::now() + chrono::Duration::hours(7);
    let today = wib_now.format("%Y-%m-%d").to_string();
    let count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM bookings WHERE booking_date = ?1",
        params![today],
        |r| r.get(0),
    )?;
    if count == 0 {
        let now = Utc::now().to_rfc3339();
        for (idx, (uid, hr, note)) in [
            ("u-student-2", 7_i64, "Latihan pagi UKM"),
            ("u-lecturer-1", 8_i64, "Olahraga pagi dosen"),
            ("u-staff-1", 12_i64, "Sesi siang staf"),
            ("u-student-1", 16_i64, "Latihan Basket sore"),
        ]
        .into_iter()
        .enumerate()
        {
            let _ = conn.execute(
                "INSERT OR IGNORE INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at)
                 VALUES (?1, ?2, ?3, 'f-basket', ?4, ?5, 'active', ?6, ?7)",
                params![
                    Uuid::new_v4().to_string(),
                    format!("BNS-{}-02{}", today.replace('-', ""), idx + 1),
                    uid,
                    today,
                    hr,
                    note,
                    now
                ],
            );
        }
    }
    Ok(())
}
