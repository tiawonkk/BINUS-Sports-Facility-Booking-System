export type UserRole = 'booker' | 'gor_verifier'
export type SportMode = 'basketball' | 'futsal' | 'volleyball' | 'badminton'
export type FacilityStatus = 'active' | 'maintenance' | 'inactive'
export type BookingStatus = 'active' | 'checked_in' | 'completed' | 'cancelled' | 'expired'

export type PageRoute = 'home' | 'jadwal' | 'booking' | 'riwayat' | 'verifikasi' | 'auth' | 'profil'

export interface UserAccount {
  id: string
  identifier: string
  email: string
  full_name: string
  role: UserRole
  status: 'active' | 'inactive'
  department: string | null
  phone: string | null
  profile_completed: boolean
}

export interface MultipurposeCourt {
  id: string // 'gor-serbaguna'
  name: string
  location: string
  status: FacilityStatus
  maintenance_note?: string | null
  open_hour: number
  close_hour: number
}

export interface SportModeMeta {
  id: SportMode
  label: string
  shortLabel: string
  equipment: string
  capacity: string
  tagline: string
  accentHex: string
  photo: string
  gallery: string[]
}

export interface BookingRecord {
  id: string
  booking_code: string
  user_id: string
  user_name: string
  user_identifier: string
  user_department: string | null
  user_phone: string | null
  facility_id: string
  sport_mode: SportMode
  booking_date: string // YYYY-MM-DD
  slot_hour: number // 6..18
  status: BookingStatus
  checked_in_at?: string | null
  completed_at?: string | null
  verified_by?: string | null
  created_at: string
  cancelled_at?: string | null
}

export interface ScheduleOverride {
  id: string
  facility_id: string
  override_date: string
  slot_hour: number | null
  reason: string
  created_by: string
  created_at: string
}

export type SlotState = 'available' | 'booked' | 'my_booking' | 'checked_in' | 'maintenance' | 'past'

export interface ComputedSlot {
  hour: number
  label: string
  state: SlotState
  booking?: BookingRecord
  maintenanceReason?: string
}
