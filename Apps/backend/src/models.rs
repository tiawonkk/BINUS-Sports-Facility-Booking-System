use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserPublic {
    pub id: String,
    pub identifier: String,
    pub email: String,
    pub full_name: String,
    pub role: String,
    pub status: String,
    pub phone: Option<String>,
    pub department: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct UserStats {
    pub total_bookings: usize,
    pub active_bookings: usize,
    pub checked_in_bookings: usize,
    pub completed_bookings: usize,
    pub cancelled_bookings: usize,
    pub favorite_facility: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ProfileResponse {
    pub user: UserPublic,
    pub stats: UserStats,
}

#[derive(Debug, Deserialize)]
pub struct UpdateProfileRequest {
    pub full_name: Option<String>,
    pub phone: Option<String>,
    pub department: Option<String>,
    pub new_password: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub identifier: String,
    pub password: String,
}

#[derive(Debug, Serialize)]
pub struct LoginResponse {
    pub status: String,
    pub token: String,
    pub access: String,
    pub user: UserPublic,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SportsFacility {
    pub id: String,
    pub name: String,
    pub sport_type: String,
    pub location: String,
    pub status: String,
    pub maintenance_note: Option<String>,
    pub open_hour: i32,
    pub close_hour: i32,
}

#[derive(Debug, Serialize)]
pub struct FacilityScheduleSummary {
    #[serde(flatten)]
    pub facility: SportsFacility,
    pub date: String,
    pub available_count: usize,
    pub total_slots: usize,
    pub slots: Vec<SlotInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SlotInfo {
    pub slot_hour: i32,
    pub label: String,
    pub status: String, // available | booked | my_booking | maintenance | past
    pub booking_id: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AvailabilityResponse {
    pub facility: SportsFacility,
    pub date: String,
    pub slots: Vec<SlotInfo>,
}

#[derive(Debug, Serialize)]
pub struct CalendarDaySummary {
    pub date: String,
    pub total_booked: usize,
    pub my_bookings: usize,
    pub available_slots: usize,
}

#[derive(Debug, Serialize)]
pub struct CalendarMonthResponse {
    pub month: String, // YYYY-MM
    pub days: Vec<CalendarDaySummary>,
}

#[derive(Debug, Deserialize)]
pub struct CreateBookingRequest {
    pub facility_id: String,
    pub booking_date: String, // YYYY-MM-DD
    pub slot_hour: i32,       // 6..=18
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateBookingRequest {
    pub facility_id: Option<String>,
    pub booking_date: Option<String>,
    pub slot_hour: Option<i32>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookingView {
    pub id: String,
    pub booking_code: String,
    pub user_id: String,
    pub user_name: String,
    pub user_identifier: String,
    pub facility_id: String,
    pub facility_name: String,
    pub facility_location: String,
    pub booking_date: String,
    pub slot_hour: i32,
    pub time_slot: String,
    pub status: String,
    pub notes: Option<String>,
    pub checked_in_at: Option<String>,
    pub created_at: String,
    pub cancelled_at: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct CreateBookingResponse {
    pub status: String,
    pub slot_status: String,
    pub booking: BookingView,
}

#[derive(Debug, Serialize)]
pub struct UpdateBookingResponse {
    pub status: String,
    pub message: String,
    pub booking: BookingView,
}

#[derive(Debug, Serialize)]
pub struct CancelBookingResponse {
    pub notification: String,
    pub reservation_status: String,
    pub slot_status: String,
    pub booking: BookingView,
}

#[derive(Debug, Deserialize)]
pub struct CreateFacilityRequest {
    pub name: String,
    pub sport_type: String,
    pub location: String,
    pub open_hour: Option<i32>,
    pub close_hour: Option<i32>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateFacilityRequest {
    pub name: Option<String>,
    pub location: Option<String>,
    pub status: Option<String>,
    pub maintenance_note: Option<String>,
    pub open_hour: Option<i32>,
    pub close_hour: Option<i32>,
}

#[derive(Debug, Deserialize)]
pub struct CreateScheduleOverrideRequest {
    pub facility_id: String,
    pub override_date: String,
    pub slot_hour: Option<i32>, // None = full day maintenance
    pub reason: String,
}

#[derive(Debug, Serialize)]
pub struct FacilityReportRow {
    pub facility_id: String,
    pub facility_name: String,
    pub total_bookings: usize,
    pub active_or_completed: usize,
    pub cancelled: usize,
    pub utilization_pct: f64,
}

#[derive(Debug, Serialize)]
pub struct ReservationReportResponse {
    pub report_type: String,
    pub period: String,
    pub total_bookings: usize,
    pub active_bookings: usize,
    pub cancelled_bookings: usize,
    pub overall_utilization_pct: f64,
    pub peak_slot: Option<String>,
    pub by_facility: Vec<FacilityReportRow>,
    pub records: Vec<BookingView>,
}

pub fn format_slot_label(hour: i32) -> String {
    format!("{:02}:00-{:02}:00", hour, hour + 1)
}
