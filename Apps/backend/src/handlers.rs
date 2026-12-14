use std::collections::{HashMap, HashSet};

use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use chrono::{Duration, NaiveDate, NaiveDateTime, NaiveTime, Utc};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

use crate::{
    auth::{can_book, can_view_reports, extract_user, is_admin, verify_password},
    db::{hash_password, SharedDb},
    error::ApiError,
    models::*,
};

fn now_wib() -> NaiveDateTime {
    (Utc::now() + Duration::hours(7)).naive_utc()
}

fn today_wib_str() -> String {
    now_wib().format("%Y-%m-%d").to_string()
}

fn parse_date(raw: &str) -> Result<NaiveDate, ApiError> {
    NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| ApiError::bad_request("Format tanggal harus YYYY-MM-DD"))
}

pub async fn health() -> Json<Value> {
    Json(json!({
        "status": "ok",
        "service": "binus-sports-backend",
        "wib_now": now_wib().format("%Y-%m-%dT%H:%M:%S+07:00").to_string()
    }))
}

pub async fn login(
    State(db): State<SharedDb>,
    Json(req): Json<LoginRequest>,
) -> Result<Json<LoginResponse>, ApiError> {
    let identifier = req.identifier.trim();
    if identifier.is_empty() || req.password.trim().is_empty() {
        return Err(ApiError::bad_request(
            "Email/NIM/NIP dan kata sandi wajib diisi",
        ));
    }

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let row: Option<(UserPublic, String)> = conn
        .query_row(
            "SELECT id, identifier, email, full_name, role, status, phone, department, password_hash
             FROM users
             WHERE LOWER(identifier) = LOWER(?1) OR LOWER(email) = LOWER(?1)",
            params![identifier],
            |r| {
                Ok((
                    UserPublic {
                        id: r.get(0)?,
                        identifier: r.get(1)?,
                        email: r.get(2)?,
                        full_name: r.get(3)?,
                        role: r.get(4)?,
                        status: r.get(5)?,
                        phone: r.get(6)?,
                        department: r.get(7)?,
                    },
                    r.get(8)?,
                ))
            },
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let Some((user, password_hash)) = row else {
        return Err(ApiError::unauthorized("Kredensial login tidak valid"));
    };

    if !verify_password(&req.password, &password_hash) {
        return Err(ApiError::unauthorized("Kredensial login tidak valid"));
    }

    if user.status != "active" {
        return Err(ApiError::forbidden("Akun pengguna tidak aktif"));
    }

    let access = match user.role.as_str() {
        "student" | "lecturer" | "staff" => "Booking Dashboard",
        "admin" => "Admin Dashboard",
        "facility_manager" => "Facility Manager Dashboard",
        _ => return Err(ApiError::forbidden("Role pengguna tidak diizinkan")),
    };

    let token = format!("bns_{}", Uuid::new_v4().simple());
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO sessions (token, user_id, role, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![token, user.id, user.role, now],
    )
    .map_err(|e| ApiError::internal(format!("Gagal membuat sesi: {e}")))?;

    Ok(Json(LoginResponse {
        status: "Login Successful".to_string(),
        token,
        access: access.to_string(),
        user,
    }))
}

pub async fn me(
    State(db): State<SharedDb>,
    headers: HeaderMap,
) -> Result<Json<UserPublic>, ApiError> {
    let user = extract_user(&headers, &db)?;
    Ok(Json(user))
}

fn load_user_stats(conn: &Connection, user_id: &str) -> Result<UserStats, ApiError> {
    let mut stmt = conn
        .prepare(
            "SELECT b.status, b.checked_in_at, f.name
             FROM bookings b
             JOIN sports_facilities f ON f.id = b.facility_id
             WHERE b.user_id = ?1",
        )
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;

    let rows = stmt
        .query_map(params![user_id], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, Option<String>>(1)?,
                r.get::<_, String>(2)?,
            ))
        })
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;

    let mut total = 0usize;
    let mut active = 0usize;
    let mut checked_in = 0usize;
    let mut completed = 0usize;
    let mut cancelled = 0usize;
    let mut fav_counts: HashMap<String, usize> = HashMap::new();

    for row in rows {
        let (st, chk, fname) = row.map_err(|e| ApiError::internal(format!("Row error: {e}")))?;
        total += 1;
        if chk.is_some() {
            checked_in += 1;
        }
        match st.as_str() {
            "active" => {
                active += 1;
                *fav_counts.entry(fname).or_insert(0) += 1;
            }
            "completed" => {
                completed += 1;
                *fav_counts.entry(fname).or_insert(0) += 1;
            }
            "cancelled" => cancelled += 1,
            _ => {}
        }
    }

    let favorite_facility = fav_counts
        .into_iter()
        .max_by_key(|(_, count)| *count)
        .map(|(name, _)| name);

    Ok(UserStats {
        total_bookings: total,
        active_bookings: active,
        checked_in_bookings: checked_in,
        completed_bookings: completed,
        cancelled_bookings: cancelled,
        favorite_facility,
    })
}

pub async fn get_profile(
    State(db): State<SharedDb>,
    headers: HeaderMap,
) -> Result<Json<ProfileResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;
    let stats = load_user_stats(&conn, &user.id)?;
    Ok(Json(ProfileResponse { user, stats }))
}

pub async fn update_profile(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Json(req): Json<UpdateProfileRequest>,
) -> Result<Json<ProfileResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let full_name = req
        .full_name
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or(user.full_name.clone());

    let phone = req
        .phone
        .map(|s| s.trim().to_string())
        .or(user.phone.clone());

    let department = req
        .department
        .map(|s| s.trim().to_string())
        .or(user.department.clone());

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    if let Some(pw) = req.new_password.as_deref().map(str::trim) {
        if !pw.is_empty() {
            if pw.len() < 6 {
                return Err(ApiError::bad_request(
                    "Kata sandi baru minimal 6 karakter",
                ));
            }
            let new_hash = hash_password(pw);
            conn.execute(
                "UPDATE users SET full_name = ?1, phone = ?2, department = ?3, password_hash = ?4 WHERE id = ?5",
                params![full_name, phone, department, new_hash, user.id],
            )
            .map_err(|e| ApiError::internal(format!("Gagal memperbarui profil: {e}")))?;
        } else {
            conn.execute(
                "UPDATE users SET full_name = ?1, phone = ?2, department = ?3 WHERE id = ?4",
                params![full_name, phone, department, user.id],
            )
            .map_err(|e| ApiError::internal(format!("Gagal memperbarui profil: {e}")))?;
        }
    } else {
        conn.execute(
            "UPDATE users SET full_name = ?1, phone = ?2, department = ?3 WHERE id = ?4",
            params![full_name, phone, department, user.id],
        )
        .map_err(|e| ApiError::internal(format!("Gagal memperbarui profil: {e}")))?;
    }

    let updated_user = UserPublic {
        full_name,
        phone,
        department,
        ..user
    };
    let stats = load_user_stats(&conn, &updated_user.id)?;

    Ok(Json(ProfileResponse {
        user: updated_user,
        stats,
    }))
}

#[derive(Deserialize)]
pub struct DateQuery {
    pub date: Option<String>,
}

fn load_facility(conn: &Connection, id: &str) -> Result<Option<SportsFacility>, ApiError> {
    conn.query_row(
        "SELECT id, name, sport_type, location, status, maintenance_note, open_hour, close_hour
         FROM sports_facilities WHERE id = ?1",
        params![id],
        |r| {
            Ok(SportsFacility {
                id: r.get(0)?,
                name: r.get(1)?,
                sport_type: r.get(2)?,
                location: r.get(3)?,
                status: r.get(4)?,
                maintenance_note: r.get(5)?,
                open_hour: r.get(6)?,
                close_hour: r.get(7)?,
            })
        },
    )
    .optional()
    .map_err(|e| ApiError::internal(format!("Database error: {e}")))
}

fn build_slots(
    conn: &Connection,
    facility: &SportsFacility,
    date_str: &str,
    viewer_user_id: &str,
) -> Result<Vec<SlotInfo>, ApiError> {
    let parsed_date = parse_date(date_str)?;
    let now = now_wib();

    let mut stmt = conn
        .prepare(
            "SELECT slot_hour, user_id, id
             FROM bookings
             WHERE facility_id = ?1 AND booking_date = ?2 AND status = 'active'",
        )
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;

    let mut booked_map: HashMap<i32, (String, String)> = HashMap::new();
    let rows = stmt
        .query_map(params![facility.id, date_str], |r| {
            Ok((
                r.get::<_, i32>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
            ))
        })
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;
    for row in rows {
        let (hour, uid, bid) = row.map_err(|e| ApiError::internal(format!("Row error: {e}")))?;
        booked_map.insert(hour, (uid, bid));
    }

    let mut ov_stmt = conn
        .prepare(
            "SELECT slot_hour FROM schedule_overrides WHERE facility_id = ?1 AND override_date = ?2",
        )
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;
    let mut full_day_maint = false;
    let mut maint_hours: HashSet<i32> = HashSet::new();
    let ov_rows = ov_stmt
        .query_map(params![facility.id, date_str], |r| {
            r.get::<_, Option<i32>>(0)
        })
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;
    for ov in ov_rows {
        match ov.map_err(|e| ApiError::internal(format!("Row error: {e}")))? {
            None => full_day_maint = true,
            Some(h) => {
                maint_hours.insert(h);
            }
        }
    }

    let mut slots = Vec::new();
    for hour in facility.open_hour..facility.close_hour {
        let slot_start = parsed_date.and_time(
            NaiveTime::from_hms_opt(hour as u32, 0, 0)
                .ok_or_else(|| ApiError::internal("Invalid hour"))?,
        );
        let (status, booking_id) = if facility.status != "active"
            || full_day_maint
            || maint_hours.contains(&hour)
        {
            ("maintenance".to_string(), None)
        } else if let Some((uid, bid)) = booked_map.get(&hour) {
            if uid == viewer_user_id {
                ("my_booking".to_string(), Some(bid.clone()))
            } else {
                ("booked".to_string(), Some(bid.clone()))
            }
        } else if slot_start <= now {
            ("past".to_string(), None)
        } else {
            ("available".to_string(), None)
        };

        slots.push(SlotInfo {
            slot_hour: hour,
            label: format_slot_label(hour),
            status,
            booking_id,
        });
    }

    Ok(slots)
}

#[derive(Deserialize)]
pub struct MonthQuery {
    pub month: Option<String>, // YYYY-MM
}

pub async fn calendar_month(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Query(query): Query<MonthQuery>,
) -> Result<Json<CalendarMonthResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let month = query
        .month
        .unwrap_or_else(|| now_wib().format("%Y-%m").to_string());
    if month.len() != 7 || !month.contains('-') {
        return Err(ApiError::bad_request("Format bulan harus YYYY-MM"));
    }

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let active_capacity: usize = conn
        .query_row(
            "SELECT COALESCE(SUM(close_hour - open_hour), 0) FROM sports_facilities WHERE status = 'active'",
            [],
            |r| r.get::<_, i64>(0),
        )
        .unwrap_or(52)
        .max(0) as usize;

    let mut stmt = conn
        .prepare(
            "SELECT booking_date, user_id
             FROM bookings
             WHERE booking_date LIKE ?1 AND status = 'active'",
        )
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;

    let pattern = format!("{month}-%");
    let rows = stmt
        .query_map(params![pattern], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        })
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?;

    let mut map: HashMap<String, (usize, usize)> = HashMap::new();
    for row in rows {
        let (date, uid) = row.map_err(|e| ApiError::internal(format!("Row error: {e}")))?;
        let entry = map.entry(date).or_insert((0, 0));
        entry.0 += 1;
        if uid == user.id {
            entry.1 += 1;
        }
    }

    let mut days: Vec<CalendarDaySummary> = map
        .into_iter()
        .map(|(date, (total_booked, my_bookings))| CalendarDaySummary {
            date,
            total_booked,
            my_bookings,
            available_slots: active_capacity.saturating_sub(total_booked),
        })
        .collect();
    days.sort_by(|a, b| a.date.cmp(&b.date));

    Ok(Json(CalendarMonthResponse { month, days }))
}

pub async fn list_facilities(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Query(query): Query<DateQuery>,
) -> Result<Json<Vec<FacilityScheduleSummary>>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let date_str = query.date.unwrap_or_else(today_wib_str);
    parse_date(&date_str)?;

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let mut stmt = conn
        .prepare(
            "SELECT id, name, sport_type, location, status, maintenance_note, open_hour, close_hour
             FROM sports_facilities
             ORDER BY CASE id
                WHEN 'f-basket' THEN 1
                WHEN 'f-futsal' THEN 2
                WHEN 'f-voli' THEN 3
                WHEN 'f-badminton' THEN 4
                ELSE 5
             END, name ASC",
        )
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let facilities: Vec<SportsFacility> = stmt
        .query_map([], |r| {
            Ok(SportsFacility {
                id: r.get(0)?,
                name: r.get(1)?,
                sport_type: r.get(2)?,
                location: r.get(3)?,
                status: r.get(4)?,
                maintenance_note: r.get(5)?,
                open_hour: r.get(6)?,
                close_hour: r.get(7)?,
            })
        })
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| ApiError::internal(format!("Row error: {e}")))?;

    let mut out = Vec::with_capacity(facilities.len());
    for facility in facilities {
        let slots = build_slots(&conn, &facility, &date_str, &user.id)?;
        let available_count = slots.iter().filter(|s| s.status == "available").count();
        let total_slots = slots.len();
        out.push(FacilityScheduleSummary {
            facility,
            date: date_str.clone(),
            available_count,
            total_slots,
            slots,
        });
    }

    Ok(Json(out))
}

pub async fn check_availability(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Path(facility_id): Path<String>,
    Query(query): Query<DateQuery>,
) -> Result<Json<AvailabilityResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let date_str = query.date.unwrap_or_else(today_wib_str);
    parse_date(&date_str)?;

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let facility = load_facility(&conn, &facility_id)?
        .ok_or_else(|| ApiError::not_found("Fasilitas olahraga tidak ditemukan"))?;

    let slots = build_slots(&conn, &facility, &date_str, &user.id)?;
    Ok(Json(AvailabilityResponse {
        facility,
        date: date_str,
        slots,
    }))
}

fn fetch_booking_view(conn: &Connection, booking_id: &str) -> Result<BookingView, ApiError> {
    conn.query_row(
        "SELECT b.id, b.booking_code, b.user_id, u.full_name, u.identifier,
                b.facility_id, f.name, f.location, b.booking_date, b.slot_hour,
                b.status, b.notes, b.checked_in_at, b.created_at, b.cancelled_at
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN sports_facilities f ON f.id = b.facility_id
         WHERE b.id = ?1",
        params![booking_id],
        |r| {
            let slot_hour: i32 = r.get(9)?;
            Ok(BookingView {
                id: r.get(0)?,
                booking_code: r.get(1)?,
                user_id: r.get(2)?,
                user_name: r.get(3)?,
                user_identifier: r.get(4)?,
                facility_id: r.get(5)?,
                facility_name: r.get(6)?,
                facility_location: r.get(7)?,
                booking_date: r.get(8)?,
                slot_hour,
                time_slot: format_slot_label(slot_hour),
                status: r.get(10)?,
                notes: r.get(11)?,
                checked_in_at: r.get(12)?,
                created_at: r.get(13)?,
                cancelled_at: r.get(14)?,
            })
        },
    )
    .map_err(|e| ApiError::internal(format!("Gagal membaca booking: {e}")))
}

pub async fn create_booking(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Json(req): Json<CreateBookingRequest>,
) -> Result<(StatusCode, Json<CreateBookingResponse>), ApiError> {
    let user = extract_user(&headers, &db)?;
    if !can_book(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya Mahasiswa, Dosen, atau Staf terdaftar yang dapat membuat reservasi",
        ));
    }

    let parsed_date = parse_date(&req.booking_date)?;
    if !(6..=18).contains(&req.slot_hour) {
        return Err(ApiError::bad_request(
            "Slot waktu harus berada di jam operasional 06:00–19:00 WIB (slot_hour 6..18)",
        ));
    }

    let slot_start = parsed_date.and_time(
        NaiveTime::from_hms_opt(req.slot_hour as u32, 0, 0)
            .ok_or_else(|| ApiError::bad_request("Slot waktu tidak valid"))?,
    );
    if slot_start <= now_wib() {
        return Err(ApiError::unprocessable(
            "Tidak dapat memesan slot waktu yang sudah lewat",
        ));
    }

    let mut conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let tx = conn
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(|e| ApiError::internal(format!("Gagal memulai transaksi: {e}")))?;

    let facility = load_facility(&tx, &req.facility_id)?
        .ok_or_else(|| ApiError::not_found("Fasilitas olahraga tidak ditemukan"))?;

    if facility.status != "active" {
        return Err(ApiError::unprocessable(
            "Fasilitas sedang dalam pemeliharaan atau tidak aktif",
        ));
    }

    if req.slot_hour < facility.open_hour || req.slot_hour >= facility.close_hour {
        return Err(ApiError::bad_request(
            "Slot berada di luar jam operasional fasilitas",
        ));
    }

    let maint_override: i64 = tx
        .query_row(
            "SELECT COUNT(*) FROM schedule_overrides
             WHERE facility_id = ?1 AND override_date = ?2
               AND (slot_hour IS NULL OR slot_hour = ?3)",
            params![req.facility_id, req.booking_date, req.slot_hour],
            |r| r.get(0),
        )
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    if maint_override > 0 {
        return Err(ApiError::unprocessable(
            "Slot ini sedang ditutup untuk pemeliharaan fasilitas",
        ));
    }

    let facility_taken: i64 = tx
        .query_row(
            "SELECT COUNT(*) FROM bookings
             WHERE facility_id = ?1 AND booking_date = ?2 AND slot_hour = ?3 AND status = 'active'",
            params![req.facility_id, req.booking_date, req.slot_hour],
            |r| r.get(0),
        )
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    if facility_taken > 0 {
        return Err(ApiError::conflict(
            "FACILITY_ALREADY_BOOKED",
            "Slot ini baru saja dipesan oleh pengguna lain",
        ));
    }

    let user_conflict_court: Option<String> = tx
        .query_row(
            "SELECT f.name FROM bookings b
             JOIN sports_facilities f ON f.id = b.facility_id
             WHERE b.user_id = ?1 AND b.booking_date = ?2 AND b.slot_hour = ?3 AND b.status = 'active'
             LIMIT 1",
            params![user.id, req.booking_date, req.slot_hour],
            |r| r.get(0),
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    if let Some(court_name) = user_conflict_court {
        return Err(ApiError::conflict(
            "USER_ALREADY_BOOKED_AT_TIME",
            format!(
                "Anda sudah memiliki reservasi aktif pada slot {} di {}",
                format_slot_label(req.slot_hour),
                court_name
            ),
        ));
    }

    let booking_id = Uuid::new_v4().to_string();
    let seq: i64 = tx
        .query_row("SELECT COUNT(*) + 101 FROM bookings", [], |r| r.get(0))
        .unwrap_or(101);
    let booking_code = format!("BNS-{}-{:03}", req.booking_date.replace('-', ""), seq);
    let now = Utc::now().to_rfc3339();
    let clean_notes = req
        .notes
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let insert_res = tx.execute(
        "INSERT INTO bookings (id, booking_code, user_id, facility_id, booking_date, slot_hour, status, notes, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', ?7, ?8)",
        params![
            booking_id,
            booking_code,
            user.id,
            req.facility_id,
            req.booking_date,
            req.slot_hour,
            clean_notes,
            now
        ],
    );

    if let Err(err) = insert_res {
        let msg = err.to_string();
        if msg.contains("UNIQUE") {
            return Err(ApiError::conflict(
                "DOUBLE_BOOKING_PREVENTED",
                "Konflik jadwal terdeteksi oleh pengunci database (anti double-booking)",
            ));
        }
        return Err(ApiError::internal(format!(
            "Gagal menyimpan reservasi: {err}"
        )));
    }

    let booking = fetch_booking_view(&tx, &booking_id)?;
    tx.commit()
        .map_err(|e| ApiError::internal(format!("Gagal commit transaksi: {e}")))?;

    Ok((
        StatusCode::CREATED,
        Json(CreateBookingResponse {
            status: "Reservation Confirmed".to_string(),
            slot_status: "Booked".to_string(),
            booking,
        }),
    ))
}

pub async fn update_booking(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Path(booking_id): Path<String>,
    Json(req): Json<UpdateBookingRequest>,
) -> Result<Json<UpdateBookingResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let mut conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let tx = conn
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(|e| ApiError::internal(format!("Gagal memulai transaksi: {e}")))?;

    let current: Option<(String, String, String, i32, String, Option<String>)> = tx
        .query_row(
            "SELECT user_id, facility_id, booking_date, slot_hour, status, notes
             FROM bookings WHERE id = ?1",
            params![booking_id],
            |r| {
                Ok((
                    r.get(0)?,
                    r.get(1)?,
                    r.get(2)?,
                    r.get(3)?,
                    r.get(4)?,
                    r.get(5)?,
                ))
            },
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let Some((owner_id, cur_fac, cur_date, cur_hour, cur_status, cur_notes)) = current else {
        return Err(ApiError::not_found("Reservasi tidak ditemukan"));
    };

    if owner_id != user.id && !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Anda tidak berhak mengubah reservasi pengguna lain",
        ));
    }

    if cur_status != "active" {
        return Err(ApiError::unprocessable(
            "Hanya reservasi berstatus aktif yang dapat diubah jadwalnya",
        ));
    }

    let new_fac = req.facility_id.unwrap_or(cur_fac);
    let new_date = req.booking_date.unwrap_or(cur_date);
    let new_hour = req.slot_hour.unwrap_or(cur_hour);
    let new_notes = match req.notes {
        Some(n) => {
            let trimmed = n.trim().to_string();
            if trimmed.is_empty() {
                None
            } else {
                Some(trimmed)
            }
        }
        None => cur_notes,
    };

    let parsed_date = parse_date(&new_date)?;
    if !(6..=18).contains(&new_hour) {
        return Err(ApiError::bad_request(
            "Slot waktu harus berada di rentang 06:00–19:00 WIB",
        ));
    }

    let slot_start = parsed_date.and_time(
        NaiveTime::from_hms_opt(new_hour as u32, 0, 0)
            .ok_or_else(|| ApiError::bad_request("Slot waktu tidak valid"))?,
    );
    if slot_start <= now_wib() {
        return Err(ApiError::unprocessable(
            "Tidak dapat memindahkan reservasi ke waktu yang sudah lewat",
        ));
    }

    let facility = load_facility(&tx, &new_fac)?
        .ok_or_else(|| ApiError::not_found("Fasilitas tujuan tidak ditemukan"))?;
    if facility.status != "active" {
        return Err(ApiError::unprocessable(
            "Fasilitas tujuan sedang dalam pemeliharaan atau tidak aktif",
        ));
    }

    let maint_override: i64 = tx
        .query_row(
            "SELECT COUNT(*) FROM schedule_overrides
             WHERE facility_id = ?1 AND override_date = ?2
               AND (slot_hour IS NULL OR slot_hour = ?3)",
            params![new_fac, new_date, new_hour],
            |r| r.get(0),
        )
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;
    if maint_override > 0 {
        return Err(ApiError::unprocessable(
            "Slot tujuan sedang ditutup untuk pemeliharaan fasilitas",
        ));
    }

    let facility_taken: i64 = tx
        .query_row(
            "SELECT COUNT(*) FROM bookings
             WHERE facility_id = ?1 AND booking_date = ?2 AND slot_hour = ?3
               AND status = 'active' AND id != ?4",
            params![new_fac, new_date, new_hour, booking_id],
            |r| r.get(0),
        )
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;
    if facility_taken > 0 {
        return Err(ApiError::conflict(
            "FACILITY_ALREADY_BOOKED",
            "Slot tujuan sudah dipesan pengguna lain. Reservasi lama Anda tetap aman.",
        ));
    }

    let user_conflict: Option<String> = tx
        .query_row(
            "SELECT f.name FROM bookings b
             JOIN sports_facilities f ON f.id = b.facility_id
             WHERE b.user_id = ?1 AND b.booking_date = ?2 AND b.slot_hour = ?3
               AND b.status = 'active' AND b.id != ?4
             LIMIT 1",
            params![owner_id, new_date, new_hour, booking_id],
            |r| r.get(0),
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;
    if let Some(court_name) = user_conflict {
        return Err(ApiError::conflict(
            "USER_ALREADY_BOOKED_AT_TIME",
            format!(
                "Anda sudah punya reservasi lain di slot {} ({court_name}).",
                format_slot_label(new_hour)
            ),
        ));
    }

    let update_res = tx.execute(
        "UPDATE bookings
         SET facility_id = ?1, booking_date = ?2, slot_hour = ?3, notes = ?4
         WHERE id = ?5",
        params![new_fac, new_date, new_hour, new_notes, booking_id],
    );
    if let Err(err) = update_res {
        if err.to_string().contains("UNIQUE") {
            return Err(ApiError::conflict(
                "DOUBLE_BOOKING_PREVENTED",
                "Konflik jadwal saat mengubah reservasi",
            ));
        }
        return Err(ApiError::internal(format!(
            "Gagal memperbarui reservasi: {err}"
        )));
    }

    let booking = fetch_booking_view(&tx, &booking_id)?;
    tx.commit()
        .map_err(|e| ApiError::internal(format!("Gagal commit transaksi: {e}")))?;

    Ok(Json(UpdateBookingResponse {
        status: "Updated".to_string(),
        message: "Jadwal dan detail reservasi berhasil diperbarui".to_string(),
        booking,
    }))
}

pub async fn checkin_booking(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Path(booking_id): Path<String>,
) -> Result<Json<UpdateBookingResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let existing: Option<(String, String, Option<String>)> = conn
        .query_row(
            "SELECT user_id, status, checked_in_at FROM bookings WHERE id = ?1",
            params![booking_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let Some((owner_id, status, checked_in_at)) = existing else {
        return Err(ApiError::not_found("Reservasi tidak ditemukan"));
    };

    if owner_id != user.id && !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya pemesan atau Administrator GOR yang dapat melakukan check-in",
        ));
    }

    if status != "active" {
        return Err(ApiError::unprocessable(
            "Check-in hanya tersedia untuk reservasi berstatus aktif",
        ));
    }

    if checked_in_at.is_some() {
        let booking = fetch_booking_view(&conn, &booking_id)?;
        return Ok(Json(UpdateBookingResponse {
            status: "CheckedIn".to_string(),
            message: "Reservasi ini sudah melakukan check-in sebelumnya".to_string(),
            booking,
        }));
    }

    let now_str = now_wib().format("%Y-%m-%d %H:%M WIB").to_string();
    conn.execute(
        "UPDATE bookings SET checked_in_at = ?1 WHERE id = ?2",
        params![now_str, booking_id],
    )
    .map_err(|e| ApiError::internal(format!("Gagal mencatat check-in: {e}")))?;

    let booking = fetch_booking_view(&conn, &booking_id)?;
    Ok(Json(UpdateBookingResponse {
        status: "CheckedIn".to_string(),
        message: "Check-in GOR berhasil dicatat. Selamat berolahraga!".to_string(),
        booking,
    }))
}

#[derive(Deserialize)]
pub struct BookingListQuery {
    pub scope: Option<String>,
}

pub async fn list_my_bookings(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Query(query): Query<BookingListQuery>,
) -> Result<Json<Vec<BookingView>>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let show_all = query.scope.as_deref() == Some("all") && can_view_reports(&user.role);

    let sql = if show_all {
        "SELECT b.id, b.booking_code, b.user_id, u.full_name, u.identifier,
                b.facility_id, f.name, f.location, b.booking_date, b.slot_hour,
                b.status, b.notes, b.checked_in_at, b.created_at, b.cancelled_at
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN sports_facilities f ON f.id = b.facility_id
         ORDER BY b.booking_date DESC, b.slot_hour DESC, b.created_at DESC"
    } else {
        "SELECT b.id, b.booking_code, b.user_id, u.full_name, u.identifier,
                b.facility_id, f.name, f.location, b.booking_date, b.slot_hour,
                b.status, b.notes, b.checked_in_at, b.created_at, b.cancelled_at
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN sports_facilities f ON f.id = b.facility_id
         WHERE b.user_id = ?1
         ORDER BY b.booking_date DESC, b.slot_hour DESC, b.created_at DESC"
    };

    let mut stmt = conn
        .prepare(sql)
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let map_row = |r: &rusqlite::Row<'_>| -> rusqlite::Result<BookingView> {
        let slot_hour: i32 = r.get(9)?;
        Ok(BookingView {
            id: r.get(0)?,
            booking_code: r.get(1)?,
            user_id: r.get(2)?,
            user_name: r.get(3)?,
            user_identifier: r.get(4)?,
            facility_id: r.get(5)?,
            facility_name: r.get(6)?,
            facility_location: r.get(7)?,
            booking_date: r.get(8)?,
            slot_hour,
            time_slot: format_slot_label(slot_hour),
            status: r.get(10)?,
            notes: r.get(11)?,
            checked_in_at: r.get(12)?,
            created_at: r.get(13)?,
            cancelled_at: r.get(14)?,
        })
    };

    let rows = if show_all {
        stmt.query_map([], map_row)
    } else {
        stmt.query_map(params![user.id], map_row)
    }
    .map_err(|e| ApiError::internal(format!("Query error: {e}")))?
    .collect::<Result<Vec<_>, _>>()
    .map_err(|e| ApiError::internal(format!("Row error: {e}")))?;

    Ok(Json(rows))
}

pub async fn cancel_booking(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Path(booking_id): Path<String>,
) -> Result<Json<CancelBookingResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    let mut conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let tx = conn
        .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
        .map_err(|e| ApiError::internal(format!("Gagal memulai transaksi: {e}")))?;

    let existing: Option<(String, String, i32, String)> = tx
        .query_row(
            "SELECT user_id, booking_date, slot_hour, status FROM bookings WHERE id = ?1",
            params![booking_id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let Some((owner_id, booking_date, slot_hour, status)) = existing else {
        return Err(ApiError::not_found("Reservasi tidak ditemukan"));
    };

    if owner_id != user.id && !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Anda tidak berhak membatalkan reservasi pengguna lain",
        ));
    }

    if status != "active" {
        return Err(ApiError::unprocessable(
            "Reservasi sudah tidak aktif atau telah dibatalkan sebelumnya",
        ));
    }

    let parsed_date = parse_date(&booking_date)?;
    let start_dt = parsed_date.and_time(
        NaiveTime::from_hms_opt(slot_hour as u32, 0, 0)
            .ok_or_else(|| ApiError::internal("Invalid slot hour"))?,
    );
    if now_wib() >= start_dt {
        return Err(ApiError::unprocessable(
            "Pembatalan hanya dapat dilakukan sebelum waktu bermain dimulai",
        ));
    }

    let now = Utc::now().to_rfc3339();
    tx.execute(
        "UPDATE bookings SET status = 'cancelled', cancelled_at = ?1 WHERE id = ?2",
        params![now, booking_id],
    )
    .map_err(|e| ApiError::internal(format!("Gagal membatalkan reservasi: {e}")))?;

    let booking = fetch_booking_view(&tx, &booking_id)?;
    tx.commit()
        .map_err(|e| ApiError::internal(format!("Gagal commit transaksi: {e}")))?;

    Ok(Json(CancelBookingResponse {
        notification: "Cancellation Successful".to_string(),
        reservation_status: "Cancelled".to_string(),
        slot_status: "Available".to_string(),
        booking,
    }))
}

pub async fn admin_create_facility(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Json(req): Json<CreateFacilityRequest>,
) -> Result<(StatusCode, Json<SportsFacility>), ApiError> {
    let user = extract_user(&headers, &db)?;
    if !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya Sports Facility Administrator yang dapat menambah fasilitas",
        ));
    }

    if req.name.trim().is_empty() || req.location.trim().is_empty() {
        return Err(ApiError::bad_request(
            "Nama dan lokasi fasilitas wajib diisi",
        ));
    }

    let open_hour = req.open_hour.unwrap_or(6);
    let close_hour = req.close_hour.unwrap_or(19);
    if open_hour < 0 || close_hour > 24 || close_hour <= open_hour {
        return Err(ApiError::bad_request("Rentang jam operasional tidak valid"));
    }

    let sport_type = match req.sport_type.as_str() {
        "basketball" | "futsal" | "volleyball" | "badminton" | "other" => req.sport_type,
        _ => "other".to_string(),
    };

    let id = format!("f-{}", Uuid::new_v4().simple());
    let now = Utc::now().to_rfc3339();
    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    conn.execute(
        "INSERT INTO sports_facilities (id, name, sport_type, location, status, maintenance_note, open_hour, close_hour, updated_at)
         VALUES (?1, ?2, ?3, ?4, 'active', NULL, ?5, ?6, ?7)",
        params![
            id,
            req.name.trim(),
            sport_type,
            req.location.trim(),
            open_hour,
            close_hour,
            now
        ],
    )
    .map_err(|e| ApiError::internal(format!("Gagal menambah fasilitas: {e}")))?;

    let created = load_facility(&conn, &id)?
        .ok_or_else(|| ApiError::internal("Gagal memuat fasilitas baru"))?;

    Ok((StatusCode::CREATED, Json(created)))
}

pub async fn admin_update_facility(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Path(facility_id): Path<String>,
    Json(req): Json<UpdateFacilityRequest>,
) -> Result<Json<SportsFacility>, ApiError> {
    let user = extract_user(&headers, &db)?;
    if !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya Sports Facility Administrator yang dapat mengubah data fasilitas",
        ));
    }

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let existing = load_facility(&conn, &facility_id)?
        .ok_or_else(|| ApiError::not_found("Fasilitas tidak ditemukan"))?;

    let name = req.name.unwrap_or(existing.name);
    let location = req.location.unwrap_or(existing.location);
    let status = req.status.unwrap_or(existing.status);
    if !matches!(status.as_str(), "active" | "maintenance" | "inactive") {
        return Err(ApiError::bad_request(
            "Status harus active, maintenance, atau inactive",
        ));
    }
    let maintenance_note = if req.maintenance_note.is_some() {
        req.maintenance_note
    } else if status == "active" {
        None
    } else {
        existing.maintenance_note
    };
    let open_hour = req.open_hour.unwrap_or(existing.open_hour);
    let close_hour = req.close_hour.unwrap_or(existing.close_hour);
    if open_hour < 0 || close_hour > 24 || close_hour <= open_hour {
        return Err(ApiError::bad_request("Jam operasional tidak valid"));
    }

    let now = Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE sports_facilities
         SET name = ?1, location = ?2, status = ?3, maintenance_note = ?4,
             open_hour = ?5, close_hour = ?6, updated_at = ?7
         WHERE id = ?8",
        params![
            name,
            location,
            status,
            maintenance_note,
            open_hour,
            close_hour,
            now,
            facility_id
        ],
    )
    .map_err(|e| ApiError::internal(format!("Gagal memperbarui fasilitas: {e}")))?;

    let updated = load_facility(&conn, &facility_id)?
        .ok_or_else(|| ApiError::internal("Gagal membaca fasilitas"))?;

    Ok(Json(updated))
}

pub async fn admin_create_override(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Json(req): Json<CreateScheduleOverrideRequest>,
) -> Result<(StatusCode, Json<Value>), ApiError> {
    let user = extract_user(&headers, &db)?;
    if !is_admin(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya Sports Facility Administrator yang dapat mengatur penutupan jadwal",
        ));
    }

    parse_date(&req.override_date)?;
    if let Some(h) = req.slot_hour {
        if !(6..=18).contains(&h) {
            return Err(ApiError::bad_request("slot_hour harus antara 6 hingga 18"));
        }
    }

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    if load_facility(&conn, &req.facility_id)?.is_none() {
        return Err(ApiError::not_found("Fasilitas tidak ditemukan"));
    }

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO schedule_overrides (id, facility_id, override_date, slot_hour, reason, created_by, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            id,
            req.facility_id,
            req.override_date,
            req.slot_hour,
            req.reason.trim(),
            user.id,
            now
        ],
    )
    .map_err(|e| ApiError::internal(format!("Gagal menyimpan jadwal maintenance: {e}")))?;

    Ok((
        StatusCode::CREATED,
        Json(json!({
            "id": id,
            "facility_id": req.facility_id,
            "override_date": req.override_date,
            "slot_hour": req.slot_hour,
            "reason": req.reason
        })),
    ))
}

#[derive(Deserialize)]
pub struct ReportQuery {
    #[serde(rename = "type")]
    pub report_type: Option<String>,
    pub period: Option<String>,
}

pub async fn generate_report(
    State(db): State<SharedDb>,
    headers: HeaderMap,
    Query(query): Query<ReportQuery>,
) -> Result<Json<ReservationReportResponse>, ApiError> {
    let user = extract_user(&headers, &db)?;
    if !can_view_reports(&user.role) {
        return Err(ApiError::forbidden(
            "Hanya Administrator atau Facility Manager yang dapat mengakses laporan",
        ));
    }

    let report_type = query
        .report_type
        .unwrap_or_else(|| "daily".to_string())
        .to_lowercase();
    if !matches!(report_type.as_str(), "daily" | "monthly") {
        return Err(ApiError::bad_request("Tipe laporan harus daily atau monthly"));
    }

    let period = query.period.unwrap_or_else(|| {
        if report_type == "daily" {
            today_wib_str()
        } else {
            now_wib().format("%Y-%m").to_string()
        }
    });

    if report_type == "daily" {
        parse_date(&period)?;
    } else if period.len() != 7 || !period.contains('-') {
        return Err(ApiError::bad_request("Format periode bulanan harus YYYY-MM"));
    }

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci database"))?;

    let mut f_stmt = conn
        .prepare("SELECT id, name, open_hour, close_hour FROM sports_facilities ORDER BY name ASC")
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let facilities: Vec<(String, String, i32, i32)> = f_stmt
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| ApiError::internal(format!("Row error: {e}")))?;

    let pattern = if report_type == "daily" {
        period.clone()
    } else {
        format!("{period}-%")
    };
    let where_clause = if report_type == "daily" {
        "b.booking_date = ?1"
    } else {
        "b.booking_date LIKE ?1"
    };

    let sql = format!(
        "SELECT b.id, b.booking_code, b.user_id, u.full_name, u.identifier,
                b.facility_id, f.name, f.location, b.booking_date, b.slot_hour,
                b.status, b.notes, b.checked_in_at, b.created_at, b.cancelled_at
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN sports_facilities f ON f.id = b.facility_id
         WHERE {where_clause}
         ORDER BY b.booking_date DESC, b.slot_hour ASC"
    );

    let mut b_stmt = conn
        .prepare(&sql)
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?;

    let records: Vec<BookingView> = b_stmt
        .query_map(params![pattern], |r| {
            let slot_hour: i32 = r.get(9)?;
            Ok(BookingView {
                id: r.get(0)?,
                booking_code: r.get(1)?,
                user_id: r.get(2)?,
                user_name: r.get(3)?,
                user_identifier: r.get(4)?,
                facility_id: r.get(5)?,
                facility_name: r.get(6)?,
                facility_location: r.get(7)?,
                booking_date: r.get(8)?,
                slot_hour,
                time_slot: format_slot_label(slot_hour),
                status: r.get(10)?,
                notes: r.get(11)?,
                checked_in_at: r.get(12)?,
                created_at: r.get(13)?,
                cancelled_at: r.get(14)?,
            })
        })
        .map_err(|e| ApiError::internal(format!("Query error: {e}")))?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| ApiError::internal(format!("Row error: {e}")))?;

    let total_bookings = records.len();
    let active_bookings = records
        .iter()
        .filter(|b| b.status == "active" || b.status == "completed")
        .count();
    let cancelled_bookings = records.iter().filter(|b| b.status == "cancelled").count();

    let mut hour_counts: HashMap<i32, usize> = HashMap::new();
    for rec in records
        .iter()
        .filter(|b| b.status == "active" || b.status == "completed")
    {
        *hour_counts.entry(rec.slot_hour).or_insert(0) += 1;
    }
    let peak_slot = hour_counts
        .into_iter()
        .max_by_key(|(_, count)| *count)
        .map(|(h, _)| format_slot_label(h));

    let days_multiplier = if report_type == "daily" { 1.0 } else { 30.0 };
    let mut total_capacity = 0.0;
    let mut by_facility = Vec::with_capacity(facilities.len());

    for (fid, fname, open_h, close_h) in facilities {
        let cap = ((close_h - open_h).max(1) as f64) * days_multiplier;
        total_capacity += cap;
        let fac_records: Vec<&BookingView> =
            records.iter().filter(|r| r.facility_id == fid).collect();
        let fac_active = fac_records
            .iter()
            .filter(|r| r.status == "active" || r.status == "completed")
            .count();
        let fac_cancelled = fac_records.iter().filter(|r| r.status == "cancelled").count();
        let util = ((fac_active as f64 / cap) * 1000.0).round() / 10.0;

        by_facility.push(FacilityReportRow {
            facility_id: fid,
            facility_name: fname,
            total_bookings: fac_records.len(),
            active_or_completed: fac_active,
            cancelled: fac_cancelled,
            utilization_pct: util,
        });
    }

    let overall_utilization_pct = if total_capacity > 0.0 {
        ((active_bookings as f64 / total_capacity) * 1000.0).round() / 10.0
    } else {
        0.0
    };

    Ok(Json(ReservationReportResponse {
        report_type,
        period,
        total_bookings,
        active_bookings,
        cancelled_bookings,
        overall_utilization_pct,
        peak_slot,
        by_facility,
        records,
    }))
}
