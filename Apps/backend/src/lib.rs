pub mod auth;
pub mod db;
pub mod error;
pub mod handlers;
pub mod models;

use std::path::{Component, Path, PathBuf};

use axum::{
    body::Body,
    http::{header, StatusCode, Uri},
    response::{IntoResponse, Response},
    routing::{get, patch, post},
    Router,
};
use tower_http::cors::{Any, CorsLayer};

use crate::db::SharedDb;

fn web_dist_dir() -> PathBuf {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    manifest_dir.join("..").join("mobile").join("build").join("web")
}

fn mime_for_path(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "wasm" => "application/wasm",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "ico" => "image/x-icon",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    }
}

async fn serve_spa_fallback(uri: Uri) -> Response {
    let base = web_dist_dir();
    let raw = uri.path().trim_start_matches('/');

    let mut clean_rel = PathBuf::new();
    for comp in Path::new(raw).components() {
        if let Component::Normal(seg) = comp {
            clean_rel.push(seg);
        }
    }

    let candidate = if clean_rel.as_os_str().is_empty() {
        base.join("index.html")
    } else {
        base.join(&clean_rel)
    };

    let target = if candidate.is_file() {
        candidate
    } else {
        base.join("index.html")
    };

    match std::fs::read(&target) {
        Ok(bytes) => (
            StatusCode::OK,
            [
                (header::CONTENT_TYPE, mime_for_path(&target)),
                (header::CACHE_CONTROL, "no-cache"),
            ],
            Body::from(bytes),
        )
            .into_response(),
        Err(_) => (
            StatusCode::NOT_FOUND,
            "Flutter web bundle belum di-build (jalankan flutter build web --release).",
        )
            .into_response(),
    }
}

pub fn build_app(db: SharedDb) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/health", get(handlers::health))
        .route("/api/v1/auth/login", post(handlers::login))
        .route("/api/v1/auth/me", get(handlers::me))
        .route(
            "/api/v1/auth/profile",
            get(handlers::get_profile).patch(handlers::update_profile),
        )
        .route("/api/v1/calendar", get(handlers::calendar_month))
        .route("/api/v1/facilities", get(handlers::list_facilities))
        .route(
            "/api/v1/facilities/{id}/availability",
            get(handlers::check_availability),
        )
        .route("/api/v1/bookings", post(handlers::create_booking))
        .route("/api/v1/bookings/me", get(handlers::list_my_bookings))
        .route("/api/v1/bookings/{id}", patch(handlers::update_booking))
        .route(
            "/api/v1/bookings/{id}/check-in",
            post(handlers::checkin_booking),
        )
        .route("/api/v1/bookings/{id}/cancel", post(handlers::cancel_booking))
        .route(
            "/api/v1/admin/facilities",
            post(handlers::admin_create_facility),
        )
        .route(
            "/api/v1/admin/facilities/{id}",
            patch(handlers::admin_update_facility),
        )
        .route(
            "/api/v1/admin/schedule-overrides",
            post(handlers::admin_create_override),
        )
        .route("/api/v1/reports", get(handlers::generate_report))
        .fallback(get(serve_spa_fallback))
        .layer(cors)
        .with_state(db)
}
