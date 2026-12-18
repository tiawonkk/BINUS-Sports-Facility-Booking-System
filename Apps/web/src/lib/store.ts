import { DEFAULT_COURT } from '../data/media'
import type {
  BookingRecord,
  ComputedSlot,
  FacilityStatus,
  MultipurposeCourt,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from '../types'
import { isSupabaseConfigured, supabase } from './supabase'

const SESSION_KEY = 'binus_gor_user_id_v2'

export function formatDateISO(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatSlotRange(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00`
}

export function formatCheckInTime(hour: number): string {
  const prevHour = hour - 1
  return `${String(prevHour).padStart(2, '0')}:45 WIB`
}

export function getMonthCalendarDays(year: number, monthIndex: number): {
  iso: string
  dayNum: number
  inCurrentMonth: boolean
  isToday: boolean
  isPast: boolean
}[] {
  const todayISO = formatDateISO(new Date())
  const firstDay = new Date(year, monthIndex, 1)
  const startWeekday = firstDay.getDay() // 0 = Sun
  const startDate = new Date(year, monthIndex, 1 - startWeekday)

  const cells = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate)
    d.setDate(startDate.getDate() + i)
    const iso = formatDateISO(d)
    cells.push({
      iso,
      dayNum: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      isToday: iso === todayISO,
      isPast: iso < todayISO,
    })
  }
  return cells
}

export function getCheckInReminderInfo(booking: BookingRecord, now: Date = new Date()) {
  const [y, m, d] = booking.booking_date.split('-').map(Number)
  const startTime = new Date(y, m - 1, d, booking.slot_hour, 0, 0)
  const endTime = new Date(y, m - 1, d, booking.slot_hour + 1, 0, 0)
  const diffMs = startTime.getTime() - now.getTime()
  const minutesUntilStart = Math.ceil(diffMs / 60000)
  const isOngoing = now >= startTime && now < endTime
  const isCheckInWindow = minutesUntilStart <= 15 && now < endTime
  const isExpired = now >= endTime

  return {
    startTime,
    endTime,
    minutesUntilStart,
    isOngoing,
    isCheckInWindow,
    isExpired,
    checkInDeadline: formatCheckInTime(booking.slot_hour),
  }
}

function mapUserRow(row: Record<string, unknown>): UserAccount {
  const rawRole = String(row.role ?? 'booker')
  return {
    id: String(row.id),
    identifier: String(row.identifier ?? ''),
    email: String(row.email ?? ''),
    full_name: String(row.full_name ?? ''),
    role: rawRole === 'gor_verifier' || rawRole === 'admin' ? 'gor_verifier' : 'booker',
    status: row.status === 'inactive' ? 'inactive' : 'active',
    department: (row.department as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    profile_completed: Boolean(row.profile_completed),
  }
}

export async function restoreSessionUser(): Promise<UserAccount | null> {
  const savedId = localStorage.getItem(SESSION_KEY)
  if (!savedId || !isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase.from('users').select('*').eq('id', savedId).maybeSingle()
  if (error || !data) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return mapUserRow(data as Record<string, unknown>)
}

export function clearSessionUser(): void {
  localStorage.removeItem(SESSION_KEY)
}

export async function signUpUser(params: {
  email: string
  password: string
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Koneksi Supabase belum terkonfigurasi.' }
  }
  const email = params.email.trim().toLowerCase()
  const password = params.password.trim()
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Masukkan alamat email yang valid.' }
  }
  if (password.length < 6) {
    return { ok: false, error: 'Kata sandi minimal 6 karakter.' }
  }

  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle()
  if (existing) {
    return { ok: false, error: 'Email ini sudah terdaftar. Silakan masuk melalui tab Login.' }
  }

  const tempIdentifier = `PENDING-${Date.now().toString().slice(-6)}`
  const { data, error } = await supabase
    .from('users')
    .insert({
      email,
      identifier: tempIdentifier,
      full_name: email.split('@')[0],
      password_hash: password,
      role: 'booker',
      status: 'active',
      profile_completed: false,
    })
    .select('*')
    .single()

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'Gagal mendaftar akun baru.' }
  }

  const user = mapUserRow(data as Record<string, unknown>)
  localStorage.setItem(SESSION_KEY, user.id)
  return { ok: true, user }
}

export async function loginUser(params: {
  emailOrIdentifier: string
  password: string
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Koneksi Supabase belum terkonfigurasi.' }
  }
  const input = params.emailOrIdentifier.trim()
  const password = params.password.trim()
  if (!input || !password) {
    return { ok: false, error: 'Email, NIM, atau NIP dan kata sandi wajib diisi.' }
  }

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .or(`email.ilike.${input},identifier.ilike.${input}`)
    .maybeSingle()

  if (error || !data) {
    return { ok: false, error: 'Akun tidak ditemukan. Silakan Sign Up terlebih dahulu.' }
  }

  const row = data as Record<string, unknown>
  if (String(row.password_hash) !== password) {
    return { ok: false, error: 'Kata sandi salah. Periksa kembali kredensial Anda.' }
  }
  if (row.status !== 'active') {
    return { ok: false, error: 'Akun Anda sedang nonaktif.' }
  }

  const user = mapUserRow(row)
  localStorage.setItem(SESSION_KEY, user.id)
  return { ok: true, user }
}

export async function completeUserProfile(params: {
  userId: string
  fullName: string
  identifier: string
  department: string
  phone: string
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Koneksi Supabase belum terkonfigurasi.' }
  }
  const fullName = params.fullName.trim()
  const identifier = params.identifier.trim()
  const department = params.department.trim()
  const phone = params.phone.trim()

  if (!fullName || !identifier || !department || !phone) {
    return { ok: false, error: 'Semua kolom profil wajib diisi lengkap.' }
  }

  const { data, error } = await supabase
    .from('users')
    .update({
      full_name: fullName,
      identifier,
      department,
      phone,
      profile_completed: true,
    })
    .eq('id', params.userId)
    .select('*')
    .single()

  if (error || !data) {
    if (error?.code === '23505') {
      return { ok: false, error: 'NIM atau NIP tersebut sudah digunakan oleh akun lain.' }
    }
    return { ok: false, error: error?.message ?? 'Gagal menyimpan profil.' }
  }

  return { ok: true, user: mapUserRow(data as Record<string, unknown>) }
}

export async function fetchAllData(): Promise<{
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  connected: boolean
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { court: DEFAULT_COURT, bookings: [], overrides: [], connected: false }
  }

  const [facRes, bkRes, ovRes] = await Promise.all([
    supabase.from('sports_facilities').select('*').eq('id', 'gor-serbaguna').maybeSingle(),
    supabase
      .from('bookings')
      .select('*, users:user_id(full_name, identifier, email, department, phone)')
      .order('booking_date', { ascending: true })
      .order('slot_hour', { ascending: true }),
    supabase.from('schedule_overrides').select('*').order('created_at', { ascending: false }),
  ])

  const court: MultipurposeCourt = facRes.data
    ? {
        id: String(facRes.data.id),
        name: String(facRes.data.name),
        location: String(facRes.data.location),
        status: facRes.data.status as FacilityStatus,
        maintenance_note: (facRes.data.maintenance_note as string | null) ?? null,
        open_hour: Number(facRes.data.open_hour ?? 6),
        close_hour: Number(facRes.data.close_hour ?? 19),
      }
    : DEFAULT_COURT

  const bookings: BookingRecord[] = (bkRes.data ?? []).map((row: Record<string, unknown>) => {
    const u = row.users as {
      full_name?: string
      identifier?: string
      email?: string | null
      department?: string | null
      phone?: string | null
    } | null
    return {
      id: String(row.id),
      booking_code: String(row.booking_code),
      user_id: String(row.user_id),
      user_name: u?.full_name ?? 'Pengguna',
      user_identifier: u?.identifier ?? '-',
      user_email: u?.email ?? null,
      user_department: u?.department ?? null,
      user_phone: u?.phone ?? null,
      facility_id: String(row.facility_id),
      sport_mode: (row.sport_mode as SportMode) ?? 'basketball',
      booking_date: String(row.booking_date),
      slot_hour: Number(row.slot_hour),
      status: row.status as BookingRecord['status'],
      checked_in_at: (row.checked_in_at as string | null) ?? null,
      completed_at: (row.completed_at as string | null) ?? null,
      verified_by: (row.verified_by as string | null) ?? null,
      created_at: String(row.created_at),
      cancelled_at: (row.cancelled_at as string | null) ?? null,
    }
  })

  const overrides: ScheduleOverride[] = (ovRes.data ?? []).map((o: Record<string, unknown>) => ({
    id: String(o.id),
    facility_id: String(o.facility_id),
    override_date: String(o.override_date),
    slot_hour: o.slot_hour === null ? null : Number(o.slot_hour),
    reason: String(o.reason),
    created_by: String(o.created_by),
    created_at: String(o.created_at),
  }))

  return {
    court,
    bookings,
    overrides,
    connected: !facRes.error && !bkRes.error,
  }
}

export function computeCourtSlots(
  court: MultipurposeCourt,
  dateISO: string,
  bookings: BookingRecord[],
  overrides: ScheduleOverride[],
  currentUserId: string | null,
): ComputedSlot[] {
  const now = new Date()
  const todayISO = formatDateISO(now)
  const currentHour = now.getHours()
  const slots: ComputedSlot[] = []

  const fullDayOverride = overrides.find(
    (o) => o.facility_id === court.id && o.override_date === dateISO && o.slot_hour === null,
  )

  for (let hour = court.open_hour; hour < court.close_hour; hour++) {
    const label = formatSlotRange(hour)
    const isPast = dateISO < todayISO || (dateISO === todayISO && hour <= currentHour)
    const slotOverride = overrides.find(
      (o) => o.facility_id === court.id && o.override_date === dateISO && o.slot_hour === hour,
    )
    // Single multipurpose court: ANY active or checked_in booking locks the entire court for this hour!
    const occupyingBooking = bookings.find(
      (b) =>
        b.facility_id === court.id &&
        b.booking_date === dateISO &&
        b.slot_hour === hour &&
        (b.status === 'active' || b.status === 'checked_in'),
    )

    if (court.status !== 'active') {
      slots.push({
        hour,
        label,
        state: 'maintenance',
        maintenanceReason: court.maintenance_note || 'Lapangan sedang pemeliharaan',
      })
      continue
    }

    if (fullDayOverride || slotOverride) {
      slots.push({
        hour,
        label,
        state: 'maintenance',
        maintenanceReason: (slotOverride ?? fullDayOverride)?.reason ?? 'Pemeliharaan Terjadwal',
      })
      continue
    }

    if (occupyingBooking) {
      if (occupyingBooking.status === 'checked_in') {
        slots.push({ hour, label, state: 'checked_in', booking: occupyingBooking })
      } else if (currentUserId && occupyingBooking.user_id === currentUserId) {
        slots.push({ hour, label, state: 'my_booking', booking: occupyingBooking })
      } else {
        slots.push({ hour, label, state: 'booked', booking: occupyingBooking })
      }
      continue
    }

    if (isPast) {
      slots.push({ hour, label, state: 'past' })
      continue
    }

    slots.push({ hour, label, state: 'available' })
  }

  return slots
}

export async function createReservation(params: {
  user: UserAccount
  court: MultipurposeCourt
  sportMode: SportMode
  dateISO: string
  slotHour: number
}): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Database Supabase tidak terhubung.' }
  }
  if (!params.user.profile_completed) {
    return { ok: false, error: 'Lengkapi profil Anda terlebih dahulu sebelum melakukan booking.' }
  }
  if (params.user.role === 'gor_verifier') {
    return {
      ok: false,
      error: 'Akun Petugas Lapangan GOR dikhususkan untuk verifikasi QR, bukan pemesanan.',
    }
  }
  if (params.court.status !== 'active') {
    return { ok: false, error: 'Lapangan Serbaguna sedang dalam pemeliharaan atau tidak aktif.' }
  }

  const seq = String(Math.floor(100 + Math.random() * 899))
  const bookingCode = `BNS-${params.dateISO.replace(/-/g, '')}-${seq}`

  const { data, error } = await supabase
    .from('bookings')
    .insert({
      booking_code: bookingCode,
      user_id: params.user.id,
      facility_id: params.court.id,
      sport_mode: params.sportMode,
      booking_date: params.dateISO,
      slot_hour: params.slotHour,
      status: 'active',
    })
    .select('*')
    .single()

  if (error || !data) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error:
          'Slot Lapangan Serbaguna pada jam ini baru saja dipesan pengguna lain.',
      }
    }
    return { ok: false, error: error?.message ?? 'Gagal membuat reservasi.' }
  }

  return {
    ok: true,
    booking: {
      id: String(data.id),
      booking_code: String(data.booking_code),
      user_id: params.user.id,
      user_name: params.user.full_name,
      user_identifier: params.user.identifier,
      user_email: params.user.email,
      user_department: params.user.department,
      user_phone: params.user.phone,
      facility_id: params.court.id,
      sport_mode: params.sportMode,
      booking_date: params.dateISO,
      slot_hour: params.slotHour,
      status: 'active',
      created_at: String(data.created_at),
    },
  }
}

export async function cancelReservation(
  bookingId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase offline.' }
  const { error } = await supabase
    .from('bookings')
    .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
    .eq('id', bookingId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function lookupBookingByCode(
  code: string,
): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase offline.' }
  const cleanCode = code.trim().toUpperCase()
  if (!cleanCode) return { ok: false, error: 'Masukkan atau scan kode QR reservasi.' }

  const { data, error } = await supabase
    .from('bookings')
    .select('*, users:user_id(full_name, identifier, department, phone)')
    .eq('booking_code', cleanCode)
    .maybeSingle()

  if (error || !data) {
    return { ok: false, error: `Kode reservasi "${cleanCode}" tidak terdaftar di sistem GOR.` }
  }

  const row = data as Record<string, unknown>
  const u = row.users as {
    full_name?: string
    identifier?: string
    email?: string | null
    department?: string | null
    phone?: string | null
  } | null

  return {
    ok: true,
    booking: {
      id: String(row.id),
      booking_code: String(row.booking_code),
      user_id: String(row.user_id),
      user_name: u?.full_name ?? 'Pengguna',
      user_identifier: u?.identifier ?? '-',
      user_email: u?.email ?? null,
      user_department: u?.department ?? null,
      user_phone: u?.phone ?? null,
      facility_id: String(row.facility_id),
      sport_mode: (row.sport_mode as SportMode) ?? 'basketball',
      booking_date: String(row.booking_date),
      slot_hour: Number(row.slot_hour),
      status: row.status as BookingRecord['status'],
      checked_in_at: (row.checked_in_at as string | null) ?? null,
      completed_at: (row.completed_at as string | null) ?? null,
      verified_by: (row.verified_by as string | null) ?? null,
      created_at: String(row.created_at),
      cancelled_at: (row.cancelled_at as string | null) ?? null,
    },
  }
}

export async function verifyAndCheckInBooking(params: {
  bookingId: string
  verifierId: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase offline.' }
  const { error } = await supabase
    .from('bookings')
    .update({
      status: 'checked_in',
      checked_in_at: new Date().toISOString(),
      verified_by: params.verifierId,
    })
    .eq('id', params.bookingId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function completeBookingBilling(params: {
  bookingId: string
  verifierId: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase offline.' }
  const { error } = await supabase
    .from('bookings')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      verified_by: params.verifierId,
    })
    .eq('id', params.bookingId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function updateCourtStatus(
  status: FacilityStatus,
  maintenanceNote?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase offline.' }
  const { error } = await supabase
    .from('sports_facilities')
    .update({
      status,
      maintenance_note: status === 'maintenance' ? maintenanceNote || 'Pemeliharaan GOR' : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 'gor-serbaguna')
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
