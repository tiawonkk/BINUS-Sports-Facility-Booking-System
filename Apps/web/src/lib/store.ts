import { DEFAULT_FACILITIES, DEMO_USERS } from '../data/media'
import type {
  AudiencePulse,
  BookingRecord,
  ComputedSlot,
  FacilityStatus,
  ReportSummary,
  ScheduleOverride,
  SportsFacility,
  SportType,
  UserAccount,
} from '../types'
import { isSupabaseConfigured, supabase } from './supabase'

const STORAGE_KEY = 'binus_gor_web_state_v1'

export function formatDateISO(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatSlotRange(hour: number): string {
  const start = `${String(hour).padStart(2, '0')}:00`
  const end = `${String(hour + 1).padStart(2, '0')}:00`
  return `${start}–${end}`
}

export function getNextDays(count = 7): { iso: string; dayShort: string; dayNum: string; monthShort: string; isToday: boolean }[] {
  const days = []
  const now = new Date()
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  for (let i = 0; i < count; i++) {
    const d = new Date(now)
    d.setDate(now.getDate() + i)
    days.push({
      iso: formatDateISO(d),
      dayShort: dayNames[d.getDay()],
      dayNum: String(d.getDate()).padStart(2, '0'),
      monthShort: monthNames[d.getMonth()],
      isToday: i === 0,
    })
  }
  return days
}

interface PersistedState {
  facilities: SportsFacility[]
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  pulses: AudiencePulse[]
}

function createSeedState(): PersistedState {
  const today = formatDateISO()
  const tomorrow = formatDateISO(new Date(Date.now() + 86400000))
  const nowIso = new Date().toISOString()

  return {
    facilities: DEFAULT_FACILITIES,
    bookings: [
      {
        id: 'seed-bk-1',
        booking_code: `BNS-${today.replace(/-/g, '')}-001`,
        user_id: DEMO_USERS[0].id,
        user_name: DEMO_USERS[0].full_name,
        user_identifier: DEMO_USERS[0].identifier,
        user_role: DEMO_USERS[0].role,
        facility_id: 'gor-basketball',
        booking_date: today,
        slot_hour: 16,
        status: 'active',
        sparring_open: true,
        sparring_note: 'Butuh 3 pemain lagi buat 5v5 santai anak CS & DKV!',
        cheers_count: 14,
        created_at: nowIso,
      },
      {
        id: 'seed-bk-2',
        booking_code: `BNS-${today.replace(/-/g, '')}-002`,
        user_id: DEMO_USERS[1].id,
        user_name: DEMO_USERS[1].full_name,
        user_identifier: DEMO_USERS[1].identifier,
        user_role: DEMO_USERS[1].role,
        facility_id: 'gor-futsal',
        booking_date: today,
        slot_hour: 17,
        status: 'active',
        sparring_open: true,
        sparring_note: 'Fun futsal Dosen vs Mahasiswa — bawa sepatu indoor ya.',
        cheers_count: 21,
        created_at: nowIso,
      },
      {
        id: 'seed-bk-3',
        booking_code: `BNS-${today.replace(/-/g, '')}-003`,
        user_id: DEMO_USERS[2].id,
        user_name: DEMO_USERS[2].full_name,
        user_identifier: DEMO_USERS[2].identifier,
        user_role: DEMO_USERS[2].role,
        facility_id: 'gor-badminton',
        booking_date: today,
        slot_hour: 15,
        status: 'active',
        sparring_open: false,
        sparring_note: null,
        cheers_count: 8,
        created_at: nowIso,
      },
      {
        id: 'seed-bk-4',
        booking_code: `BNS-${tomorrow.replace(/-/g, '')}-004`,
        user_id: DEMO_USERS[0].id,
        user_name: DEMO_USERS[0].full_name,
        user_identifier: DEMO_USERS[0].identifier,
        user_role: DEMO_USERS[0].role,
        facility_id: 'gor-volleyball',
        booking_date: tomorrow,
        slot_hour: 10,
        status: 'active',
        sparring_open: true,
        sparring_note: 'Latihan rutin UKM Voli BINUS @Malang — terbuka untuk pemula.',
        cheers_count: 11,
        created_at: nowIso,
      },
    ],
    overrides: [],
    pulses: [
      {
        id: 'pulse-1',
        author_name: 'Christian Immanuel',
        author_role: 'student',
        sport_type: 'basketball',
        message: 'Gas 5v5 Basket jam 16:00 hari ini! Kurang 2 guard di Zona A.',
        cheers: 18,
        created_at: nowIso,
      },
      {
        id: 'pulse-2',
        author_name: 'Dr. Hendra Wijaya',
        author_role: 'lecturer',
        sport_type: 'futsal',
        message: 'Tim dosen siap tanding futsal jam 17:00, yang kalah traktir es teh kantin!',
        cheers: 29,
        created_at: nowIso,
      },
      {
        id: 'pulse-3',
        author_name: 'Rina Kusuma',
        author_role: 'staff',
        sport_type: 'badminton',
        message: 'Shuttlecock baru sudah siap di Zona D untuk sesi sore.',
        cheers: 12,
        created_at: nowIso,
      },
    ],
  }
}

function loadLocalState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seeded = createSeedState()
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
      return seeded
    }
    const parsed = JSON.parse(raw) as PersistedState
    if (!parsed.facilities?.length) return createSeedState()
    return parsed
  } catch {
    return createSeedState()
  }
}

function saveLocalState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchAllData(): Promise<{
  facilities: SportsFacility[]
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  pulses: AudiencePulse[]
  source: 'supabase' | 'local'
}> {
  if (isSupabaseConfigured && supabase) {
    try {
      const [facRes, bkRes, ovRes, pulseRes] = await Promise.all([
        supabase.from('sports_facilities').select('*').order('id'),
        supabase.from('bookings').select('*, users(full_name, identifier, role)').order('created_at', { ascending: false }),
        supabase.from('schedule_overrides').select('*').order('created_at', { ascending: false }),
        supabase.from('audience_pulses').select('*').order('created_at', { ascending: false }).limit(24),
      ])

      if (!facRes.error && !bkRes.error && facRes.data && facRes.data.length > 0) {
        const mergedFacilities: SportsFacility[] = facRes.data.map((row) => {
          const fallback = DEFAULT_FACILITIES.find((f) => f.id === row.id) ?? DEFAULT_FACILITIES[0]
          return {
            ...fallback,
            id: row.id,
            name: row.name,
            sport_type: row.sport_type,
            location: row.location,
            status: row.status,
            maintenance_note: row.maintenance_note,
            open_hour: row.open_hour,
            close_hour: row.close_hour,
          }
        })

        const mappedBookings: BookingRecord[] = (bkRes.data ?? []).map((row: Record<string, unknown>) => {
          const userObj = row.users as { full_name?: string; identifier?: string; role?: UserAccount['role'] } | null
          return {
            id: String(row.id),
            booking_code: String(row.booking_code),
            user_id: String(row.user_id),
            user_name: userObj?.full_name ?? 'BINUSIAN',
            user_identifier: userObj?.identifier ?? '-',
            user_role: userObj?.role ?? 'student',
            facility_id: String(row.facility_id),
            booking_date: String(row.booking_date),
            slot_hour: Number(row.slot_hour),
            status: row.status as BookingRecord['status'],
            sparring_open: Boolean(row.sparring_open),
            sparring_note: (row.sparring_note as string | null) ?? null,
            cheers_count: Number(row.cheers_count ?? 0),
            created_at: String(row.created_at),
            cancelled_at: (row.cancelled_at as string | null) ?? null,
          }
        })

        const mappedOverrides: ScheduleOverride[] = (ovRes.data ?? []).map((o: Record<string, unknown>) => ({
          id: String(o.id),
          facility_id: String(o.facility_id),
          override_date: String(o.override_date),
          slot_hour: o.slot_hour === null ? null : Number(o.slot_hour),
          reason: String(o.reason),
          created_by: String(o.created_by),
          created_at: String(o.created_at),
        }))

        const mappedPulses: AudiencePulse[] = (pulseRes.data ?? []).map((p: Record<string, unknown>) => ({
          id: String(p.id),
          author_name: String(p.author_name),
          author_role: (p.author_role as UserAccount['role']) ?? 'student',
          sport_type: (p.sport_type as SportType) ?? 'basketball',
          message: String(p.message),
          cheers: Number(p.cheers ?? 1),
          created_at: String(p.created_at),
        }))

        return {
          facilities: mergedFacilities,
          bookings: mappedBookings,
          overrides: mappedOverrides,
          pulses: mappedPulses,
          source: 'supabase',
        }
      }
    } catch {
      // Fall through cleanly to local interactive state
    }
  }

  const local = loadLocalState()
  return { ...local, source: 'local' }
}

export function computeFacilitySlots(
  facility: SportsFacility,
  dateISO: string,
  bookings: BookingRecord[],
  overrides: ScheduleOverride[],
  currentUserId: string,
): ComputedSlot[] {
  const now = new Date()
  const todayISO = formatDateISO(now)
  const currentHour = now.getHours()
  const slots: ComputedSlot[] = []

  const fullDayOverride = overrides.find(
    (o) => o.facility_id === facility.id && o.override_date === dateISO && o.slot_hour === null,
  )

  for (let hour = facility.open_hour; hour < facility.close_hour; hour++) {
    const label = formatSlotRange(hour)
    const isPast = dateISO < todayISO || (dateISO === todayISO && hour <= currentHour)
    const slotOverride = overrides.find(
      (o) => o.facility_id === facility.id && o.override_date === dateISO && o.slot_hour === hour,
    )
    const activeBooking = bookings.find(
      (b) =>
        b.facility_id === facility.id &&
        b.booking_date === dateISO &&
        b.slot_hour === hour &&
        b.status === 'active',
    )

    if (facility.status !== 'active') {
      slots.push({
        hour,
        label,
        state: 'maintenance',
        maintenanceReason:
          facility.maintenance_note ||
          (facility.status === 'maintenance' ? 'Pemeliharaan Lapangan' : 'Fasilitas Nonaktif'),
      })
      continue
    }

    if (fullDayOverride || slotOverride) {
      slots.push({
        hour,
        label,
        state: 'maintenance',
        maintenanceReason: (slotOverride ?? fullDayOverride)?.reason ?? 'Jadwal Pemeliharaan',
      })
      continue
    }

    if (activeBooking) {
      slots.push({
        hour,
        label,
        state: activeBooking.user_id === currentUserId ? 'my_booking' : 'booked',
        booking: activeBooking,
      })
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

export async function createBooking(params: {
  user: UserAccount
  facility: SportsFacility
  dateISO: string
  slotHour: number
  sparringOpen: boolean
  sparringNote: string
  currentBookings: BookingRecord[]
}): Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }> {
  const { user, facility, dateISO, slotHour, sparringOpen, sparringNote, currentBookings } = params

  if (user.role === 'facility_manager') {
    return {
      ok: false,
      error: 'Peran Facility Manager bersifat read-only dan tidak dapat membuat reservasi.',
    }
  }

  if (facility.status !== 'active') {
    return { ok: false, error: 'Lapangan sedang dalam status pemeliharaan atau tidak aktif.' }
  }

  // Client-side pre-check mirroring DB partial unique indexes
  const facilityTaken = currentBookings.some(
    (b) =>
      b.facility_id === facility.id &&
      b.booking_date === dateISO &&
      b.slot_hour === slotHour &&
      b.status === 'active',
  )
  if (facilityTaken) {
    return { ok: false, error: 'Slot baru saja dipesan pengguna lain (Anti Double-Booking).' }
  }

  const userConflict = currentBookings.some(
    (b) =>
      b.user_id === user.id &&
      b.booking_date === dateISO &&
      b.slot_hour === slotHour &&
      b.status === 'active',
  )
  if (userConflict) {
    return { ok: false, error: 'Anda sudah memiliki reservasi aktif pada tanggal & jam ini.' }
  }

  const seq = String(Math.floor(100 + Math.random() * 899))
  const bookingCode = `BNS-${dateISO.replace(/-/g, '')}-${seq}`

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('bookings')
      .insert({
        booking_code: bookingCode,
        user_id: user.id,
        facility_id: facility.id,
        booking_date: dateISO,
        slot_hour: slotHour,
        status: 'active',
        sparring_open: sparringOpen,
        sparring_note: sparringOpen ? sparringNote.trim() || null : null,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return {
          ok: false,
          error: 'Konflik jadwal terdeteksi oleh database Supabase (slot sudah terisi atau Anda sudah booking di jam yang sama).',
        }
      }
      return { ok: false, error: `Supabase error: ${error.message}` }
    }

    return {
      ok: true,
      booking: {
        id: String(data.id),
        booking_code: String(data.booking_code),
        user_id: user.id,
        user_name: user.full_name,
        user_identifier: user.identifier,
        user_role: user.role,
        facility_id: facility.id,
        booking_date: dateISO,
        slot_hour: slotHour,
        status: 'active',
        sparring_open: sparringOpen,
        sparring_note: sparringOpen ? sparringNote.trim() || null : null,
        cheers_count: 0,
        created_at: String(data.created_at),
      },
    }
  }

  // Local Interactive Mode (persisted in localStorage)
  const local = loadLocalState()
  const newBooking: BookingRecord = {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    booking_code: bookingCode,
    user_id: user.id,
    user_name: user.full_name,
    user_identifier: user.identifier,
    user_role: user.role,
    facility_id: facility.id,
    booking_date: dateISO,
    slot_hour: slotHour,
    status: 'active',
    sparring_open: sparringOpen,
    sparring_note: sparringOpen ? sparringNote.trim() || null : null,
    cheers_count: 1,
    created_at: new Date().toISOString(),
  }
  local.bookings = [newBooking, ...local.bookings]
  saveLocalState(local)
  return { ok: true, booking: newBooking }
}

export async function cancelBooking(
  bookingId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cancelledAt = new Date().toISOString()

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled', cancelled_at: cancelledAt })
      .eq('id', bookingId)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  const local = loadLocalState()
  local.bookings = local.bookings.map((b) =>
    b.id === bookingId ? { ...b, status: 'cancelled', cancelled_at: cancelledAt } : b,
  )
  saveLocalState(local)
  return { ok: true }
}

export async function updateFacilityStatus(
  facilityId: string,
  status: FacilityStatus,
  maintenanceNote?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('sports_facilities')
      .update({
        status,
        maintenance_note: status === 'maintenance' ? maintenanceNote || 'Pemeliharaan rutin GOR' : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', facilityId)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  const local = loadLocalState()
  local.facilities = local.facilities.map((f) =>
    f.id === facilityId
      ? {
          ...f,
          status,
          maintenance_note: status === 'maintenance' ? maintenanceNote || 'Pemeliharaan rutin GOR' : null,
        }
      : f,
  )
  saveLocalState(local)
  return { ok: true }
}

export async function addScheduleOverride(params: {
  facilityId: string
  dateISO: string
  slotHour: number | null
  reason: string
  adminId: string
}): Promise<{ ok: true; override: ScheduleOverride } | { ok: false; error: string }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('schedule_overrides')
      .insert({
        facility_id: params.facilityId,
        override_date: params.dateISO,
        slot_hour: params.slotHour,
        reason: params.reason,
        created_by: params.adminId,
      })
      .select()
      .single()
    if (error) return { ok: false, error: error.message }
    return {
      ok: true,
      override: {
        id: String(data.id),
        facility_id: params.facilityId,
        override_date: params.dateISO,
        slot_hour: params.slotHour,
        reason: params.reason,
        created_by: params.adminId,
        created_at: String(data.created_at),
      },
    }
  }

  const local = loadLocalState()
  const override: ScheduleOverride = {
    id: `ov-${Date.now()}`,
    facility_id: params.facilityId,
    override_date: params.dateISO,
    slot_hour: params.slotHour,
    reason: params.reason,
    created_by: params.adminId,
    created_at: new Date().toISOString(),
  }
  local.overrides = [override, ...local.overrides]
  saveLocalState(local)
  return { ok: true, override }
}

export async function postAudiencePulse(params: {
  user: UserAccount
  sportType: SportType
  message: string
}): Promise<{ ok: true; pulse: AudiencePulse } | { ok: false; error: string }> {
  const cleanMsg = params.message.trim()
  if (!cleanMsg) return { ok: false, error: 'Tulis pesan singkat terlebih dahulu.' }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('audience_pulses')
      .insert({
        author_name: params.user.full_name,
        author_role: params.user.role,
        sport_type: params.sportType,
        message: cleanMsg,
        cheers: 1,
      })
      .select()
      .single()
    if (error) return { ok: false, error: error.message }
    return {
      ok: true,
      pulse: {
        id: String(data.id),
        author_name: params.user.full_name,
        author_role: params.user.role,
        sport_type: params.sportType,
        message: cleanMsg,
        cheers: 1,
        created_at: String(data.created_at),
      },
    }
  }

  const local = loadLocalState()
  const pulse: AudiencePulse = {
    id: `pulse-${Date.now()}`,
    author_name: params.user.full_name,
    author_role: params.user.role,
    sport_type: params.sportType,
    message: cleanMsg,
    cheers: 1,
    created_at: new Date().toISOString(),
  }
  local.pulses = [pulse, ...local.pulses]
  saveLocalState(local)
  return { ok: true, pulse }
}

export async function cheerPulse(pulseId: string, currentCheers: number): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('audience_pulses').update({ cheers: currentCheers + 1 }).eq('id', pulseId)
    return
  }
  const local = loadLocalState()
  local.pulses = local.pulses.map((p) => (p.id === pulseId ? { ...p, cheers: p.cheers + 1 } : p))
  saveLocalState(local)
}

export function buildReport(
  facilities: SportsFacility[],
  bookings: BookingRecord[],
  type: 'daily' | 'monthly',
  period: string,
): ReportSummary {
  const filtered = bookings.filter((b) =>
    type === 'daily' ? b.booking_date === period : b.booking_date.startsWith(period),
  )
  const active = filtered.filter((b) => b.status === 'active' || b.status === 'completed')
  const cancelled = filtered.filter((b) => b.status === 'cancelled')

  const daysMultiplier = type === 'daily' ? 1 : 30
  const totalPossibleSlots = facilities.reduce(
    (acc, f) => acc + (f.close_hour - f.open_hour) * daysMultiplier,
    0,
  )
  const utilizationPct =
    totalPossibleSlots > 0 ? Math.min(100, Math.round((active.length / totalPossibleSlots) * 1000) / 10) : 0

  const hourCounts = new Map<number, number>()
  for (const b of active) {
    hourCounts.set(b.slot_hour, (hourCounts.get(b.slot_hour) ?? 0) + 1)
  }
  let peakHour = 16
  let peakCount = 0
  for (const [h, c] of hourCounts.entries()) {
    if (c > peakCount) {
      peakHour = h
      peakCount = c
    }
  }

  const byFacility = facilities.map((f) => {
    const fAll = filtered.filter((b) => b.facility_id === f.id)
    const fActive = fAll.filter((b) => b.status === 'active' || b.status === 'completed')
    const fCancel = fAll.filter((b) => b.status === 'cancelled')
    const cap = (f.close_hour - f.open_hour) * daysMultiplier
    return {
      facility_id: f.id,
      name: f.name,
      sport_type: f.sport_type,
      bookings: fActive.length,
      cancelled: fCancel.length,
      utilizationPct: cap > 0 ? Math.round((fActive.length / cap) * 1000) / 10 : 0,
    }
  })

  return {
    period,
    type,
    totalBookings: filtered.length,
    activeBookings: active.length,
    cancelledBookings: cancelled.length,
    utilizationPct,
    peakHourLabel: peakCount > 0 ? formatSlotRange(peakHour) : 'Belum ada',
    peakHourCount: peakCount,
    byFacility,
    transactions: filtered,
  }
}

export function exportReportCsv(report: ReportSummary, facilities: SportsFacility[]): void {
  const headers = ['Booking Code', 'Date', 'Time Slot', 'Facility', 'User', 'Identifier', 'Role', 'Status']
  const rows = report.transactions.map((t) => {
    const fac = facilities.find((f) => f.id === t.facility_id)?.name ?? t.facility_id
    return [
      t.booking_code,
      t.booking_date,
      formatSlotRange(t.slot_hour),
      `"${fac}"`,
      `"${t.user_name}"`,
      t.user_identifier,
      t.user_role,
      t.status,
    ].join(',')
  })
  const csv = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `BINUS-GOR-Report-${report.type}-${report.period}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
