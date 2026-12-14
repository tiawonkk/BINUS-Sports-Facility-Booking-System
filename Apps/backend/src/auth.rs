use argon2::{
    password_hash::{PasswordHash, PasswordVerifier},
    Argon2,
};
use axum::http::HeaderMap;
use rusqlite::{params, OptionalExtension};

use crate::{db::SharedDb, error::ApiError, models::UserPublic};

pub fn verify_password(raw: &str, hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(raw.as_bytes(), &parsed)
        .is_ok()
}

pub fn extract_user(headers: &HeaderMap, db: &SharedDb) -> Result<UserPublic, ApiError> {
    let auth_header = headers
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .ok_or_else(|| ApiError::unauthorized("Token autentikasi tidak ditemukan"))?;

    let token = auth_header
        .strip_prefix("Bearer ")
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .ok_or_else(|| ApiError::unauthorized("Format Authorization harus Bearer <token>"))?;

    let conn = db
        .lock()
        .map_err(|_| ApiError::internal("Gagal mengunci koneksi database"))?;

    let user = conn
        .query_row(
            "SELECT u.id, u.identifier, u.email, u.full_name, u.role, u.status, u.phone, u.department
             FROM sessions s
             JOIN users u ON u.id = s.user_id
             WHERE s.token = ?1",
            params![token],
            |row| {
                Ok(UserPublic {
                    id: row.get(0)?,
                    identifier: row.get(1)?,
                    email: row.get(2)?,
                    full_name: row.get(3)?,
                    role: row.get(4)?,
                    status: row.get(5)?,
                    phone: row.get(6)?,
                    department: row.get(7)?,
                })
            },
        )
        .optional()
        .map_err(|e| ApiError::internal(format!("Database error: {e}")))?
        .ok_or_else(|| ApiError::unauthorized("Sesi tidak valid atau sudah berakhir"))?;

    if user.status != "active" {
        return Err(ApiError::forbidden("Akun pengguna tidak aktif"));
    }

    Ok(user)
}

pub fn can_book(role: &str) -> bool {
    matches!(role, "student" | "lecturer" | "staff")
}

pub fn is_admin(role: &str) -> bool {
    role == "admin"
}

pub fn can_view_reports(role: &str) -> bool {
    matches!(role, "admin" | "facility_manager")
}
