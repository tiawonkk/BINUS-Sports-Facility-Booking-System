export type UserRole = 'student' | 'lecturer' | 'staff' | 'admin' | 'facility_manager'
export type SportType = 'basketball' | 'futsal' | 'volleyball' | 'badminton'
export type FacilityStatus = 'active' | 'maintenance' | 'inactive'
export type BookingStatus = 'active' | 'cancelled' | 'completed' | 'expired'

export interface UserAccount {
  id: string
  identifier: string
  email: string
  full_name: string
  role: UserRole
  status: 'active' | 'inactive'
  avatar_tint: string
  department: string
}

export interface SportsFacility {
  id: string
  name: string
  short_name: string
  sport_type: SportType
  location: string
  status: FacilityStatus
  maintenance_note?: string | null
  open_hour: number
  close_hour: number
  surface: string
  capacity: string
  tagline: string
  accent_hex: string
  hero_photo: string
  gallery_photos: string[]
}

export interface BookingRecord {
  id: string
  booking_code: string
  user_id: string
  user_name: string
  user_identifier: string
  user_role: UserRole
  facility_id: string
  booking_date: string // YYYY-MM-DD
  slot_hour: number // 6..18
  status: BookingStatus
  sparring_open: boolean
  sparring_note?: string | null
  cheers_count: number
  created_at: string
  cancelled_at?: string | null
}

export interface ScheduleOverride {
  id: string
  facility_id: string
  override_date: string
  slot_hour: number | null // null = full day
  reason: string
  created_by: string
  created_at: string
}

export interface AudiencePulse {
  id: string
  author_name: string
  author_role: UserRole
  sport_type: SportType
  message: string
  cheers: number
  created_at: string
}

export type SlotState = 'available' | 'booked' | 'my_booking' | 'maintenance' | 'past'

export interface ComputedSlot {
  hour: number
  label: string
  state: SlotState
  booking?: BookingRecord
  maintenanceReason?: string
}

export interface ReportSummary {
  period: string
  type: 'daily' | 'monthly'
  totalBookings: number
  activeBookings: number
  cancelledBookings: number
  utilizationPct: number
  peakHourLabel: string
  peakHourCount: number
  byFacility: {
    facility_id: string
    name: string
    sport_type: SportType
    bookings: number
    cancelled: number
    utilizationPct: number
  }[]
  transactions: BookingRecord[]
}
