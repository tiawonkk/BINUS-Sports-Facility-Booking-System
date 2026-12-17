import React, { useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Lock,
  QrCode,
  Share2,
  UserCheck,
} from 'lucide-react'
import { downloadSvgAsPng } from '../lib/qrDownload'
import { getSportModeMeta, SPORT_MODES } from '../data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  PageRoute,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from '../types'
import {
  computeCourtSlots,
  createReservation,
  formatCheckInTime,
  formatDateISO,
  formatSlotRange,
} from '../lib/store'

interface BookingPageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount | null
  selectedDate: string
  onSelectDate: (iso: string) => void
  selectedMode: SportMode
  onSelectMode: (mode: SportMode) => void
  preselectedHour: number | null
  onClearPreselectedHour: () => void
  onBookingCreated: (booking: BookingRecord) => void
  onNavigate: (page: PageRoute) => void
}

const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

function buildNext7Days() {
  const out = []
  const base = new Date()
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    out.push({
      iso: formatDateISO(d),
      dayLabel: i === 0 ? 'Hari ini' : DAY_SHORT[d.getDay()],
      dayNum: d.getDate(),
      monthLabel: MONTH_SHORT[d.getMonth()],
    })
  }
  return out
}

export const BookingPage: React.FC<BookingPageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  selectedDate,
  onSelectDate,
  selectedMode,
  onSelectMode,
  preselectedHour,
  onClearPreselectedHour,
  onBookingCreated,
  onNavigate,
}) => {
  const todayISO = formatDateISO(new Date())
  const next7Days = useMemo(() => buildNext7Days(), [])
  const [selectedHour, setSelectedHour] = useState<number | null>(preselectedHour)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<BookingRecord | null>(null)
  const [copied, setCopied] = useState(false)
  const qrRef = useRef<SVGSVGElement | null>(null)

  const slots = useMemo(
    () => computeCourtSlots(court, selectedDate, bookings, overrides, currentUser?.id ?? null),
    [court, selectedDate, bookings, overrides, currentUser?.id],
  )

  const slotGroups = useMemo(
    () => [
      { label: 'Pagi', items: slots.filter((s) => s.hour < 11) },
      { label: 'Siang', items: slots.filter((s) => s.hour >= 11 && s.hour < 15) },
      { label: 'Sore', items: slots.filter((s) => s.hour >= 15) },
    ],
    [slots],
  )

  const activeModeMeta = getSportModeMeta(selectedMode)

  // GATE 1: Not logged in
  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#EFF6FF] text-[#0055A5]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Login atau Sign Up Terlebih Dahulu
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
            Untuk melakukan pemesanan <strong>Lapangan Serbaguna GOR BINUS @Malang</strong>, silakan
            masuk atau daftar akun baru lalu lengkapi profil Anda terlebih dahulu.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="h-11 rounded-md bg-[#0055A5] px-6 text-xs font-bold text-white transition hover:bg-[#004488]"
            >
              Masuk atau Daftar Sekarang
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="h-11 rounded-md border border-[#CBD5E1] bg-white px-5 text-xs font-bold text-[#334155] transition hover:border-[#0F172A]"
            >
              Lihat Jadwal Dulu
            </button>
          </div>
        </div>
      </div>
    )
  }

  // GATE 2: GOR Verifier role
  if (currentUser.role === 'gor_verifier') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#EFF6FF] text-[#0055A5]">
            <QrCode className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0F172A]">
            Akun Anda adalah Petugas Lapangan GOR
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#475569]">
            Akun <strong>{currentUser.email}</strong> bertugas memverifikasi dan scan QR peserta di
            lapangan. Gunakan halaman <strong>Verifikasi QR GOR</strong>.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('verifikasi')}
            className="mt-6 h-11 rounded-md bg-[#0055A5] px-6 text-xs font-bold text-white transition hover:bg-[#004488]"
          >
            Buka Halaman Verifikasi QR GOR
          </button>
        </div>
      </div>
    )
  }

  // GATE 3: Profile incomplete
  if (!currentUser.profile_completed) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#FDE68A] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#FFFBEB] text-[#B45309]">
            <UserCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F172A]">
            Lengkapi Profil Sebelum Booking
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
            Akun <strong>{currentUser.email}</strong> sudah aktif, namun Anda perlu melengkapi Nama
            Lengkap, NIM atau NIP, Jurusan atau Unit, dan No. HP agar Petugas GOR bisa
            memverifikasi QR Anda.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className="mt-6 h-11 rounded-md bg-[#0055A5] px-6 text-xs font-bold text-white transition hover:bg-[#004488]"
          >
            Lengkapi Profil Sekarang
          </button>
        </div>
      </div>
    )
  }

  const handleConfirmBooking = async () => {
    if (selectedHour === null) return
    setSubmitting(true)
    setErrorMsg(null)
    const res = await createReservation({
      user: currentUser,
      court,
      sportMode: selectedMode,
      dateISO: selectedDate,
      slotHour: selectedHour,
    })
    setSubmitting(false)
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    onBookingCreated(res.booking)
    setConfirmed(res.booking)
    setSelectedHour(null)
    onClearPreselectedHour()
  }

  const buildWhatsAppShareUrl = (bk: BookingRecord) => {
    const modeLabel = getSportModeMeta(bk.sport_mode).label
    const text = [
      `Jadwal Main GOR BINUS @Malang`,
      `Lapangan Serbaguna · ${modeLabel}`,
      `Tanggal: ${bk.booking_date}`,
      `Jam: ${formatSlotRange(bk.slot_hour)} WIB`,
      `Check-In QR: ${formatCheckInTime(bk.slot_hour)} WIB`,
      `Kode Booking: ${bk.booking_code}`,
      `Pemesan: ${bk.user_name}`,
    ].join('\n')
    return `https://wa.me/?text=${encodeURIComponent(text)}`
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="border-b border-[#E2E8F0] pb-5">
        <div className="font-mono-code text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
          Reservasi 1 Lapangan Serbaguna · Anti Double-Booking
        </div>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A] sm:text-3xl">
          Booking {court.name}
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Pemesan: <strong className="text-[#0F172A]">{currentUser.full_name}</strong> ·{' '}
          <span className="font-mono-code">{currentUser.identifier}</span> ·{' '}
          {currentUser.department}
        </p>
      </div>

      {/* Jakob's Law 2-Column Booking Flow */}
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left 7 Cols: Mode + Date + Grouped Time Slots */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Pilih Mode Olahraga */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-extrabold text-[#0F172A]">1. Pilih Mode Olahraga</h2>
              <span className="font-mono-code text-[11px] text-[#64748B]">4 konfigurasi</span>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Petugas GOR akan menyiapkan perlengkapan ring, gawang, atau net sesuai pilihan Anda.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SPORT_MODES.map((m) => {
                const active = m.id === selectedMode
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`flex flex-col items-start rounded-md border p-3 text-left transition duration-150 ${
                      active
                        ? 'border-[#0055A5] bg-[#EFF6FF] text-[#0055A5]'
                        : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{m.shortLabel}</span>
                    <span
                      className={`mt-1 text-[11px] font-medium ${
                        active ? 'text-[#0055A5]/80' : 'text-[#64748B]'
                      }`}
                    >
                      {m.capacity}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Step 2: Pilih Tanggal & Slot 1 Jam */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  2. Pilih Tanggal dan Jam Main
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Slot yang sudah terisi oleh cabang lain otomatis terkunci.
                </p>
              </div>
              <input
                type="date"
                min={todayISO}
                value={selectedDate}
                onChange={(e) => {
                  onSelectDate(e.target.value)
                  setSelectedHour(null)
                  setErrorMsg(null)
                }}
                className="font-mono-code h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#0F172A]"
              />
            </div>

            {/* 7-Day Quick Strip */}
            <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {next7Days.map((d) => {
                const active = selectedDate === d.iso
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      onSelectDate(d.iso)
                      setSelectedHour(null)
                      setErrorMsg(null)
                    }}
                    className={`flex min-w-[74px] shrink-0 flex-col items-center rounded-md border px-2.5 py-2 transition duration-150 ${
                      active
                        ? 'border-[#0055A5] bg-[#0055A5] text-white'
                        : 'border-[#E2E8F0] bg-[#FAFBFD] text-[#0F172A] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span className={`text-[10px] font-semibold ${active ? 'text-white/80' : 'text-[#64748B]'}`}>
                      {d.dayLabel}
                    </span>
                    <span className="tabular-nums text-xs font-extrabold">
                      {d.dayNum} {d.monthLabel}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Gestalt-Grouped Slot Grid */}
            <div className="mt-5 space-y-4">
              {slotGroups.map((group) => (
                <div key={group.label}>
                  <div className="mb-2 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                    {group.label}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {group.items.map((slot) => {
                      const picked = selectedHour === slot.hour
                      const clickable = slot.state === 'available'
                      return (
                        <button
                          key={slot.hour}
                          type="button"
                          disabled={!clickable}
                          onClick={() => {
                            setSelectedHour(slot.hour)
                            setConfirmed(null)
                            setErrorMsg(null)
                          }}
                          className={`flex min-h-[52px] flex-col items-start justify-center rounded-md border px-3 py-2 text-left transition duration-150 ${
                            picked
                              ? 'border-[#0055A5] bg-[#0055A5] text-white'
                              : clickable
                                ? 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0055A5] hover:bg-[#EFF6FF]'
                                : slot.state === 'my_booking'
                                  ? 'cursor-not-allowed border-[#BFDBFE] bg-[#EFF6FF] text-[#0055A5]'
                                  : 'cursor-not-allowed border-[#F1F5F9] bg-[#F3F5F8] text-[#94A3B8]'
                          }`}
                        >
                          <span className="font-mono-code text-xs font-bold">{slot.label}</span>
                          <span
                            className={`mt-0.5 text-[11px] font-semibold ${
                              picked
                                ? 'text-white/90'
                                : clickable
                                  ? 'text-[#15803D]'
                                  : ''
                            }`}
                          >
                            {picked
                              ? 'Dipilih'
                              : clickable
                                ? 'Tersedia'
                                : slot.state === 'my_booking'
                                  ? 'Tiket Saya'
                                  : slot.state === 'maintenance'
                                    ? 'Maintenance'
                                    : slot.state === 'past'
                                      ? 'Lewat'
                                      : 'Terisi'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Sticky Summary / Digital Boarding Pass QR (Peak-End Rule) */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          {confirmed ? (
            <div className="overflow-hidden rounded-lg border border-[#0055A5] bg-white shadow-sm">
              {/* Boarding Pass Header */}
              <div className="flex items-center justify-between bg-[#0055A5] px-5 py-4 text-white">
                <div>
                  <div className="text-[11px] font-semibold text-white/80">
                    Tiket Reservasi Resmi
                  </div>
                  <div className="text-base font-extrabold tracking-tight">
                    Lapangan Serbaguna GOR
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Aktif
                </span>
              </div>

              {/* QR Section */}
              <div className="flex flex-col items-center border-b border-dashed border-[#CBD5E1] px-5 py-6">
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
                  <QRCodeSVG ref={qrRef} value={confirmed.booking_code} size={168} level="M" />
                </div>
                <div className="font-mono-code mt-3 text-base font-extrabold tracking-tight text-[#0F172A]">
                  {confirmed.booking_code}
                </div>

                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(confirmed.booking_code)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1600)
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-[11px] font-bold text-[#334155] transition hover:border-[#0F172A]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copied ? 'Disalin' : 'Salin Kode'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSvgAsPng(qrRef.current, `QR-${confirmed.booking_code}.png`)
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0F172A] px-3 text-[11px] font-bold text-white transition hover:bg-[#0055A5]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh QR</span>
                  </button>
                  <a
                    href={buildWhatsAppShareUrl(confirmed)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#15803D] px-3 text-[11px] font-bold text-white transition hover:bg-[#166534]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Metadata & 15-Minute Reminder */}
              <div className="p-5">
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Mode Olahraga</span>
                    <span className="font-bold text-[#0F172A]">
                      {getSportModeMeta(confirmed.sport_mode).label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Tanggal &amp; Jam</span>
                    <span className="font-mono-code font-bold text-[#0F172A]">
                      {confirmed.booking_date} · {formatSlotRange(confirmed.slot_hour)} WIB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Batas Check-In</span>
                    <span className="font-mono-code font-bold text-[#0055A5]">
                      {formatCheckInTime(confirmed.slot_hour)} WIB
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs text-[#1E3A8A]">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A5]" />
                  <span>
                    <strong>Pengingat 15 Menit:</strong> Tiba di GOR pukul{' '}
                    <strong className="font-mono-code">
                      {formatCheckInTime(confirmed.slot_hour)}
                    </strong>{' '}
                    untuk scan QR ke Petugas Lapangan GOR.
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('riwayat')}
                    className="h-10 flex-1 rounded-md bg-[#0055A5] text-xs font-bold text-white transition hover:bg-[#004488]"
                  >
                    Lihat di Riwayat
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="h-10 rounded-md border border-[#CBD5E1] px-4 text-xs font-bold text-[#334155] transition hover:border-[#0F172A]"
                  >
                    Pesan Lagi
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6">
              <div className="font-mono-code text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
                Ringkasan Reservasi
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-[#0F172A]">{court.name}</h2>

              <div className="mt-4 overflow-hidden rounded-md border border-[#E2E8F0]">
                <img
                  src={activeModeMeta.photo}
                  alt={activeModeMeta.label}
                  className="h-36 w-full object-cover"
                />
                <div className="bg-[#FAFBFD] px-3.5 py-2.5">
                  <div className="text-xs font-extrabold text-[#0F172A]">
                    {activeModeMeta.label} · {activeModeMeta.capacity}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#64748B]">
                    {activeModeMeta.equipment}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#E2E8F0] pt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Tanggal</span>
                  <span className="font-mono-code font-bold text-[#0F172A]">{selectedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Jam Main</span>
                  <span className="font-mono-code font-bold text-[#0F172A]">
                    {selectedHour !== null ? `${formatSlotRange(selectedHour)} WIB` : 'Belum dipilih'}
                  </span>
                </div>
                {selectedHour !== null && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Batas Check-In 15 Menit</span>
                    <span className="font-mono-code font-bold text-[#0055A5]">
                      {formatCheckInTime(selectedHour)} WIB
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Biaya Civitas</span>
                  <span className="font-bold text-[#15803D]">GRATIS</span>
                </div>
              </div>

              {errorMsg && (
                <div className="mt-4 flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={selectedHour === null || submitting}
                onClick={handleConfirmBooking}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#0055A5] text-xs font-bold text-white transition duration-150 hover:bg-[#004488] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mengunci Slot Jadwal...</span>
                  </>
                ) : (
                  <span>Konfirmasi Booking &amp; Terbitkan QR</span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
