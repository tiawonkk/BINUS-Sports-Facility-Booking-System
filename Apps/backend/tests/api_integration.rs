use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use binus_sports_backend::{build_app, db::init_db};
use chrono::{Duration, Utc};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use tower::ServiceExt;

async fn send_json(
    app: &axum::Router,
    method: &str,
    uri: &str,
    token: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(t) = token {
        builder = builder.header("authorization", format!("Bearer {t}"));
    }
    let req = if let Some(json_body) = body {
        builder = builder.header("content-type", "application/json");
        builder
            .body(Body::from(json_body.to_string()))
            .expect("request build")
    } else {
        builder.body(Body::empty()).expect("request build")
    };

    let res = app.clone().oneshot(req).await.expect("oneshot");
    let status = res.status();
    let bytes = res.into_body().collect().await.expect("collect").to_bytes();
    let parsed: Value = serde_json::from_slice(&bytes).unwrap_or_else(|_| json!({}));
    (status, parsed)
}

async fn login_as(app: &axum::Router, identifier: &str) -> String {
    let (status, body) = send_json(
        app,
        "POST",
        "/api/v1/auth/login",
        None,
        Some(json!({ "identifier": identifier, "password": "binus2026" })),
    )
    .await;
    assert_eq!(status, StatusCode::OK, "login failed for {identifier}: {body}");
    body["token"].as_str().expect("token").to_string()
}

fn future_date(days_ahead: i64) -> String {
    (Utc::now() + Duration::hours(7) + Duration::days(days_ahead))
        .format("%Y-%m-%d")
        .to_string()
}

#[tokio::test]
async fn test_full_booking_lifecycle_and_anti_double_booking() {
    let db = init_db(":memory:").expect("init in-memory db");
    let app = build_app(db);
    let date = future_date(3);
    let month = &date[..7];

    // 1. Auth across roles + reject invalid credentials
    let (bad_status, _) = send_json(
        &app,
        "POST",
        "/api/v1/auth/login",
        None,
        Some(json!({ "identifier": "2702248190", "password": "wrong" })),
    )
    .await;
    assert_eq!(bad_status, StatusCode::UNAUTHORIZED);

    let student1_token = login_as(&app, "2702248190").await;
    let student2_token = login_as(&app, "2702291042").await;
    let admin_token = login_as(&app, "ADM-01").await;
    let manager_token = login_as(&app, "MGR-01").await;

    // 2. Profile read & update
    let (prof_status, prof_body) = send_json(
        &app,
        "PATCH",
        "/api/v1/auth/profile",
        Some(&student1_token),
        Some(json!({
            "full_name": "Christian I. Updated",
            "phone": "0812-9999-8888",
            "department": "AI & Data Science"
        })),
    )
    .await;
    assert_eq!(prof_status, StatusCode::OK);
    assert_eq!(prof_body["user"]["full_name"], "Christian I. Updated");
    assert_eq!(prof_body["user"]["phone"], "0812-9999-8888");
    assert!(prof_body["stats"]["total_bookings"].as_u64().unwrap() >= 1);

    // 3. Create reservation with notes
    let (create_status, create_body) = send_json(
        &app,
        "POST",
        "/api/v1/bookings",
        Some(&student1_token),
        Some(json!({
            "facility_id": "f-basket",
            "booking_date": date,
            "slot_hour": 14,
            "notes": "Latihan 3x3"
        })),
    )
    .await;
    assert_eq!(create_status, StatusCode::CREATED);
    let booking_id = create_body["booking"]["id"].as_str().unwrap().to_string();
    assert_eq!(create_body["booking"]["notes"], "Latihan 3x3");

    // 4. Calendar month summary reflects booking
    let (cal_status, cal_body) = send_json(
        &app,
        "GET",
        &format!("/api/v1/calendar?month={month}"),
        Some(&student1_token),
        None,
    )
    .await;
    assert_eq!(cal_status, StatusCode::OK);
    assert!(cal_body["days"]
        .as_array()
        .unwrap()
        .iter()
        .any(|d| d["date"] == date && d["my_bookings"].as_u64().unwrap() >= 1));

    // 5. Anti-Double-Booking #1 & #2
    let (dup_court_status, dup_court_body) = send_json(
        &app,
        "POST",
        "/api/v1/bookings",
        Some(&student2_token),
        Some(json!({
            "facility_id": "f-basket",
            "booking_date": date,
            "slot_hour": 14
        })),
    )
    .await;
    assert_eq!(dup_court_status, StatusCode::CONFLICT);
    assert_eq!(dup_court_body["error"]["code"], "FACILITY_ALREADY_BOOKED");

    let (dup_user_status, dup_user_body) = send_json(
        &app,
        "POST",
        "/api/v1/bookings",
        Some(&student1_token),
        Some(json!({
            "facility_id": "f-futsal",
            "booking_date": date,
            "slot_hour": 14
        })),
    )
    .await;
    assert_eq!(dup_user_status, StatusCode::CONFLICT);
    assert_eq!(dup_user_body["error"]["code"], "USER_ALREADY_BOOKED_AT_TIME");

    // 6. Reschedule booking atomically to 15:00 + update notes (and check-in!)
    let (upd_status, upd_body) = send_json(
        &app,
        "PATCH",
        &format!("/api/v1/bookings/{booking_id}"),
        Some(&student1_token),
        Some(json!({
            "facility_id": "f-futsal",
            "booking_date": date,
            "slot_hour": 15,
            "notes": "Pindah ke Futsal 5v5"
        })),
    )
    .await;
    assert_eq!(upd_status, StatusCode::OK);
    assert_eq!(upd_body["booking"]["facility_id"], "f-futsal");
    assert_eq!(upd_body["booking"]["slot_hour"], 15);
    assert_eq!(upd_body["booking"]["notes"], "Pindah ke Futsal 5v5");

    let (chk_status, chk_body) = send_json(
        &app,
        "POST",
        &format!("/api/v1/bookings/{booking_id}/check-in"),
        Some(&student1_token),
        None,
    )
    .await;
    assert_eq!(chk_status, StatusCode::OK);
    assert!(chk_body["booking"]["checked_in_at"].is_string());

    // 7. Cancel frees slot back to Available
    let (cancel_status, cancel_body) = send_json(
        &app,
        "POST",
        &format!("/api/v1/bookings/{booking_id}/cancel"),
        Some(&student1_token),
        None,
    )
    .await;
    assert_eq!(cancel_status, StatusCode::OK);
    assert_eq!(cancel_body["slot_status"], "Available");

    // 8. RBAC: Facility Manager cannot mutate facilities (403), Admin can (200)
    let (mgr_patch_status, _) = send_json(
        &app,
        "PATCH",
        "/api/v1/admin/facilities/f-voli",
        Some(&manager_token),
        Some(json!({ "status": "maintenance", "maintenance_note": "Perbaikan net" })),
    )
    .await;
    assert_eq!(mgr_patch_status, StatusCode::FORBIDDEN);

    let (adm_patch_status, _) = send_json(
        &app,
        "PATCH",
        "/api/v1/admin/facilities/f-voli",
        Some(&admin_token),
        Some(json!({ "status": "maintenance", "maintenance_note": "Perbaikan net" })),
    )
    .await;
    assert_eq!(adm_patch_status, StatusCode::OK);

    // 9. Reports: Facility Manager allowed (200), Student denied (403)
    let (stu_rep_status, _) = send_json(
        &app,
        "GET",
        &format!("/api/v1/reports?type=daily&period={date}"),
        Some(&student1_token),
        None,
    )
    .await;
    assert_eq!(stu_rep_status, StatusCode::FORBIDDEN);

    let (mgr_rep_status, _) = send_json(
        &app,
        "GET",
        &format!("/api/v1/reports?type=daily&period={date}"),
        Some(&manager_token),
        None,
    )
    .await;
    assert_eq!(mgr_rep_status, StatusCode::OK);
}
