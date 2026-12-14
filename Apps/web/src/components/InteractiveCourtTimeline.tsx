import React, { useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FlipHorizontal2,
  Loader2,
  MapPin,
  QrCode,
  ShieldAlert,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react'
import type {
  BookingRecord,
  ComputedSlot,
  ScheduleOverride,
  SportsFacility,
  UserAccount,
} from '../types'
import { computeFacilitySlots, formatSlotRange, getNextDays } from '../lib/store'

interface InteractiveCourtTimelineProps {
  facilities: SportsFacility[]
  selectedFacilityId: string
  onSelectFacility: (id: string) => void
  selectedDate: string
  onSelectDate: (iso: string) => void
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount
  onBookSlot: (params: {
    facility: SportsFacility
    dateISO: string
    slotHour: number
    sparringOpen: boolean
    sparringNote: string
  }) => Promise<{ ok: true; booking: BookingRecord } | { ok: false; error: string }>
}

export const InteractiveCourtTimeline: React.FC<InteractiveCourtTimelineProps> = ({
  facilities,
  selectedFacilityId,
  onSelectFacility,
  selectedDate,
  onSelectDate,
  bookings,
  overrides,
  currentUser,
  onBookSlot,
}) => {
  const days = useMemo(() => getNextDays(7), [])
  const facility = facilities.find((f) => f.id === selectedFacilityId) ?? facilities[0]
  const [selectedHour, setSelectedHour] = useState<number | null>(null)
  const [sparringOpen, setSparringOpen] = useState(true)
  const [sparringNote, setSparringNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmedTicket, setConfirmedTicket] = useState<BookingRecord | null>(null)
  const [flippedQr, setFlippedQr] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [activePhotoIdx, setActivePhotoIdx] = useState(0)

  const slots: ComputedSlot[] = useMemo(
    () => computeFacilitySlots(facility, selectedDate, bookings, overrides, currentUser.id),
    [facility, selectedDate, bookings, overrides, currentUser.id],
  )

  const availableCount = slots.filter((s) => s.state === 'available').length
  const activePhoto = facility.gallery_photos[activePhotoIdx % facility.gallery_photos.length] ?? facility.hero_photo

  const handleConfirm = async () => {
    if (selectedHour === null) return
    setSubmitting(true)
    setErrorMsg(null)
    const res = await onBookSlot({
      facility,
      dateISO: selectedDate,
      slotHour: selectedHour,
      sparringOpen,
      sparringNote,
    })
    setSubmitting(false)
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setConfirmedTicket(res.booking)
    setFlippedQr(false)
    setSelectedHour(null)
    setSparringNote('')
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 1800)
  }

  return (
    <section id="booking-stage" className="relative w-full bg-[#F6F8FB] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Editorial Heading + Photographic Sport Filmstrip Selector (No Bento!) */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="font-mono-code inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#0E74D8] uppercase">
              <Clock className="h-3.5 w-3.5" />
              Live Court Availability · 06:00–19:00 WIB
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#111318] sm:text-5xl">
              Kunci Jadwalmu dalam{' '}
              <span className="font-serif-display font-normal italic text-[#0E74D8]">
                30 Detik
              </span>
            </h2>
          </div>

          {/* 7-Day Horizontal Kinetic Date Strip */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {days.map((d) => {
              const active = d.iso === selectedDate
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => {
                    onSelectDate(d.iso)
                    setSelectedHour(null)
                    setErrorMsg(null)
                  }}
                  className={`flex min-w-[68px] flex-col items-center rounded-2xl border px-3.5 py-2.5 transition ${
                    active
                      ? 'border-[#111318] bg-[#111318] text-white shadow-lg shadow-slate-900/15'
                      : 'border-[#E2E8F0] bg-white text-[#111318] hover:border-[#0E74D8]/40'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase ${
                      active ? 'text-[#D4FF3F]' : 'text-[#64748B]'
                    }`}
                  >
                    {d.isToday ? 'Hari Ini' : d.dayShort}
                  </span>
                  <span className="tabular-nums mt-0.5 text-lg font-extrabold">{d.dayNum}</span>
                  <span className={`text-[10px] ${active ? 'text-white/70' : 'text-[#64748B]'}`}>
                    {d.monthShort}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Photographic Sport Mode Strip — 4 Full-Bleed Image Pills */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facilities.map((f) => {
            const isSelected = f.id === facility.id
            const isMaint = f.status !== 'active'
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onSelectFacility(f.id)
                  setSelectedHour(null)
                  setActivePhotoIdx(0)
                  setErrorMsg(null)
                }}
                className={`group relative h-28 overflow-hidden rounded-[22px] border text-left transition-all duration-300 sm:h-32 ${
                  isSelected
                    ? 'scale-[1.01] border-[#111318] ring-2 ring-[#111318] ring-offset-2 ring-offset-[#F6F8FB]'
                    : 'border-black/10 opacity-85 hover:opacity-100'
                }`}
              >
                <img
                  src={f.hero_photo}
                  alt={f.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 transition ${
                    isSelected
                      ? 'bg-gradient-to-t from-[#111318]/90 via-[#111318]/35 to-transparent'
                      : 'bg-gradient-to-t from-[#111318]/85 via-[#111318]/50 to-[#111318]/20'
                  }`}
                />
                <div className="absolute top-2.5 right-2.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      isMaint
                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                        : isSelected
                          ? 'bg-[#D4FF3F] text-[#111318]'
                          : 'bg-white/20 text-white backdrop-blur-md'
                    }`}
                  >
                    {isMaint ? 'Maintenance' : 'Aktif'}
                  </span>
                </div>
                <div className="absolute inset-x-3.5 bottom-3">
                  <p className="text-sm font-extrabold text-white sm:text-base">{f.short_name}</p>
                  <p className="truncate text-[11px] text-white/75">{f.surface}</p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Main Split Interactive Stage: Full Photographic Banner + Kinetic Slot Ribbon | Live 3D Ticket Pass */}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left 7 Cols: Live Photo Banner + Interactive 13-Slot Ribbon */}
          <div className="lg:col-span-7">
            {/* Photographic Court Hero Banner with Photo Switcher Dots */}
            <div className="relative h-60 w-full overflow-hidden rounded-[28px] bg-[#111318] shadow-xl shadow-slate-900/10 sm:h-72">
              <img
                src={activePhoto}
                alt={facility.name}
                className="h-full w-full object-cover transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1017] via-[#0D1017]/30 to-transparent" />

              {/* Photo Gallery Thumbnails Switcher */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-[#111318]/65 p-1.5 backdrop-blur-md">
                {facility.gallery_photos.map((photo, idx) => (
                  <button
                    key={photo + idx}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    aria-label={`Lihat foto ${idx + 1}`}
                    className={`h-8 w-8 overflow-hidden rounded-full border-2 transition ${
                      idx === activePhotoIdx
                        ? 'scale-105 border-[#D4FF3F]'
                        : 'border-white/30 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>

              <div className="absolute inset-x-5 bottom-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                    <MapPin className="h-3 w-3 text-[#D4FF3F]" />
                    {facility.location}
                  </span>
                  <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                    {facility.name}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-white/80 sm:text-sm">
                    {facility.tagline}
                  </p>
                </div>
                <div className="shrink-0 rounded-2xl bg-white/12 px-4 py-2.5 text-right backdrop-blur-md">
                  <div className="tabular-nums text-2xl font-extrabold text-[#D4FF3F]">
                    {availableCount}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider text-white/80 uppercase">
                    Slot Kosong
                  </div>
                </div>
              </div>
            </div>

            {/* Maintenance Alert Banner if applicable */}
            {facility.status !== 'active' && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
                <Wrench className="h-4 w-4 shrink-0" />
                <span>
                  {facility.maintenance_note ||
                    'Lapangan ini sedang dalam pemeliharaan oleh Admin GOR.'}
                </span>
              </div>
            )}

            {/* Interactive 13-Slot Kinetic Ribbon (06:00–19:00 WIB) */}
            <div className="mt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-[#475569] uppercase">
                  Pilih Slot 1 Jam ({selectedDate})
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#475569]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Tersedia
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0E74D8]" /> Booking Saya
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" /> Terisi
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Maintenance
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {slots.map((slot) => {
                  const isPicked = selectedHour === slot.hour
                  const clickable = slot.state === 'available'

                  let styleClass =
                    'border-[#E2E8F0] bg-white text-[#111318] hover:border-[#0E74D8] hover:shadow-md'
                  let badgeText = 'Tersedia'

                  if (isPicked) {
                    styleClass =
                      'border-[#111318] bg-[#111318] text-white shadow-lg shadow-slate-900/20 scale-[1.02]'
                    badgeText = 'Dipilih ✓'
                  } else if (slot.state === 'my_booking') {
                    styleClass = 'border-[#0E74D8]/40 bg-[#EBF5FF] text-[#0B4F96]'
                    badgeText = 'Tiket Saya'
                  } else if (slot.state === 'booked') {
                    styleClass = 'border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] cursor-not-allowed'
                    badgeText = slot.booking?.sparring_open ? 'Terisi · Sparring' : 'Terisi'
                  } else if (slot.state === 'maintenance') {
                    styleClass = 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] cursor-not-allowed'
                    badgeText = 'Maintenance'
                  } else if (slot.state === 'past') {
                    styleClass =
                      'border-transparent bg-[#EEF2F6]/65 text-[#94A3B8] cursor-not-allowed'
                    badgeText = 'Lewat'
                  }

                  return (
                    <button
                      key={slot.hour}
                      type="button"
                      disabled={!clickable}
                      onClick={() => {
                        setSelectedHour(slot.hour)
                        setConfirmedTicket(null)
                        setErrorMsg(null)
                      }}
                      className={`group flex flex-col items-start rounded-2xl border px-3.5 py-3 text-left transition-all duration-200 ${styleClass}`}
                    >
                      <span className="font-mono-code text-sm font-bold">{slot.label}</span>
                      <span
                        className={`mt-1 text-[11px] font-semibold ${
                          isPicked
                            ? 'text-[#D4FF3F]'
                            : slot.state === 'available'
                              ? 'text-[#15803D]'
                              : ''
                        }`}
                      >
                        {badgeText}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: 3D Interactive Boarding-Pass / E-Ticket Builder (Capsule inspired) */}
          <div className="lg:col-span-5">
            <div className="stage-perspective sticky top-6">
              {confirmedTicket ? (
                /* Confirmed Flippable 3D E-Receipt Pass */
                <div className="relative overflow-hidden rounded-[30px] border border-[#111318]/15 bg-[#111318] p-6 text-white shadow-[0_32px_70px_-18px_rgba(17,19,24,0.45)]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D] px-3 py-1 text-[11px] font-bold text-[#86EFAC]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reservasi Terkonfirmasi
                    </span>
                    <button
                      type="button"
                      onClick={() => setFlippedQr((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      <span>{flippedQr ? 'Detail Tiket' : 'QR Check-In'}</span>
                    </button>
                  </div>

                  {!flippedQr ? (
                    <div className="mt-6">
                      <p className="font-mono-code text-xs text-white/55">KODE E-RECEIPT</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="font-mono-code text-2xl font-extrabold tracking-tight text-[#D4FF3F]">
                          {confirmedTicket.booking_code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(confirmedTicket.booking_code)}
                          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#4ADE80]" /> Disalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Salin
                            </>
                          )}
                        </button>
                      </div>

                      <div className="my-5 border-t border-dashed border-white/20" />

                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-white/55">Lapangan</span>
                          <span className="font-bold text-white">{facility.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-white/55">Tanggal</span>
                          <span className="font-mono-code font-semibold text-white">
                            {confirmedTicket.booking_date}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-white/55">Jam Bermain</span>
                          <span className="font-mono-code font-bold text-[#D4FF3F]">
                            {formatSlotRange(confirmedTicket.slot_hour)} WIB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-white/55">Pemesan</span>
                          <span className="font-semibold text-white">
                            {confirmedTicket.user_name} ({confirmedTicket.user_identifier})
                          </span>
                        </div>
                      </div>

                      {confirmedTicket.sparring_open && (
                        <div className="mt-5 rounded-2xl bg-white/8 p-3.5 text-xs text-white/85">
                          <span className="font-bold text-[#D4FF3F]">Open Sparring Aktif: </span>
                          {confirmedTicket.sparring_note || 'Terbuka bagi civitas BINUS yang ingin bergabung!'}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Back Side: Visual QR Check-In Pass */
                    <div className="mt-6 flex flex-col items-center py-4 text-center">
                      <div className="rounded-3xl bg-white p-5 text-[#111318] shadow-inner">
                        <QrCode className="h-36 w-36 stroke-[1.4]" />
                      </div>
                      <p className="font-mono-code mt-4 text-sm font-bold text-[#D4FF3F]">
                        {confirmedTicket.booking_code}
                      </p>
                      <p className="mt-1 text-xs text-white/65">
                        Tunjukkan QR ini ke petugas meja GOR maksimal 15 menit sebelum jam main.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmedTicket(null)}
                    className="mt-6 w-full rounded-full bg-white py-3 text-xs font-extrabold text-[#111318] transition hover:bg-[#D4FF3F]"
                  >
                    Pesan Slot Lainnya
                  </button>
                </div>
              ) : (
                /* Live Boarding-Pass Builder Before Confirmation */
                <div className="overflow-hidden rounded-[30px] border border-[#111318]/12 bg-[#111318] p-6 text-white shadow-[0_30px_65px_-20px_rgba(17,19,24,0.4)]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-[11px] font-semibold tracking-wider text-[#D4FF3F] uppercase">
                      E-PASS BUILDER
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/80">
                      <CalendarDays className="h-3 w-3" />
                      {selectedDate}
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-extrabold text-white">{facility.name}</h3>
                  <p className="text-xs text-white/60">
                    {facility.capacity} · {facility.surface}
                  </p>

                  <div className="my-5 border-t border-dashed border-white/18" />

                  {selectedHour === null ? (
                    <div className="rounded-2xl border border-dashed border-white/20 bg-white/4 px-4 py-8 text-center">
                      <Sparkles className="mx-auto h-7 w-7 text-[#D4FF3F]" />
                      <p className="mt-3 text-sm font-bold text-white">
                        Pilih 1 jam tersedia di sebelah kiri
                      </p>
                      <p className="mt-1 text-xs text-white/60">
                        Tiket digital E-Receipt Anda akan langsung terakit otomatis di kartu ini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3.5">
                        <div>
                          <div className="text-[11px] text-white/60">Slot Pilihan</div>
                          <div className="font-mono-code text-xl font-extrabold text-[#D4FF3F]">
                            {formatSlotRange(selectedHour)} WIB
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-white/60">Biaya Civitas</div>
                          <div className="text-sm font-extrabold text-[#4ADE80]">GRATIS</div>
                        </div>
                      </div>

                      {/* Interactive Audience Feature: Open Sparring Toggle */}
                      <div className="rounded-2xl border border-white/12 bg-white/5 p-3.5">
                        <label className="flex cursor-pointer items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-xs font-bold text-white">
                            <Users className="h-4 w-4 text-[#D4FF3F]" />
                            Buka Open Sparring (Ajak Audiens)
                          </span>
                          <input
                            type="checkbox"
                            checked={sparringOpen}
                            onChange={(e) => setSparringOpen(e.target.checked)}
                            className="h-4 w-4 accent-[#D4FF3F]"
                          />
                        </label>
                        {sparringOpen && (
                          <input
                            type="text"
                            value={sparringNote}
                            onChange={(e) => setSparringNote(e.target.value)}
                            maxLength={90}
                            placeholder="Contoh: Butuh 2 pemain lagi buat 5v5 santai!"
                            className="mt-2.5 w-full rounded-xl border border-white/15 bg-[#191C24] px-3 py-2 text-xs text-white placeholder:text-white/40 focus:border-[#D4FF3F] focus:outline-none"
                          />
                        )}
                      </div>

                      {currentUser.role === 'facility_manager' && (
                        <div className="flex items-start gap-2 rounded-xl bg-amber-500/15 p-3 text-xs text-amber-200">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            Akun Facility Manager bersifat read-only. Ganti peran ke Mahasiswa/Dosen/Staf
                            untuk memesan lapangan.
                          </span>
                        </div>
                      )}

                      {errorMsg && (
                        <div className="flex items-start gap-2 rounded-xl bg-red-500/20 p-3 text-xs text-red-200">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={submitting || currentUser.role === 'facility_manager'}
                        onClick={handleConfirm}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D4FF3F] py-3.5 text-sm font-extrabold text-[#111318] transition hover:bg-[#c8f72c] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Mengunci Slot Atomik...</span>
                          </>
                        ) : (
                          <span>Kunci Slot &amp; Terbitkan E-Receipt</span>
                        )}
                      </button>
                    </div>
                  )}

                  <p className="mt-4 text-center text-[11px] text-white/45">
                    Dilindungi Partial Unique Index · Maks 1 slot aktif per pengguna di jam yang sama
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
