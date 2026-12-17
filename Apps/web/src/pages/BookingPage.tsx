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

  const activeModeMeta = getSportModeMeta(selectedMode)

  // GATE 1: Not logged in
  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#EBF5FF] text-[#0E74D8]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#111318]">
            Login atau Sign Up Terlebih Dahulu
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5B6475]">
            Untuk melakukan pemesanan <strong>Lapangan Serbaguna GOR BINUS @Malang</strong>, silakan
            masuk atau daftar akun baru lalu lengkapi profil Anda terlebih dahulu.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="rounded-md bg-[#0E74D8] px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0B5FB5]"
            >
              Masuk atau Daftar Sekarang
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="rounded-md border border-[#CBD5E1] bg-white px-5 py-2.5 text-xs font-bold text-[#334155] hover:border-[#111318]"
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
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#111318] text-[#D4FF3F]">
            <QrCode className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#111318]">
            Akun Anda adalah Petugas Lapangan GOR
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5B6475]">
            Akun <strong>{currentUser.email}</strong> bertugas memverifikasi &amp; scan QR peserta
            di lapangan. Gunakan halaman <strong>Verifikasi QR GOR</strong>.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('verifikasi')}
            className="mt-6 rounded-md bg-[#111318] px-6 py-2.5 text-xs font-extrabold text-[#D4FF3F]"
          >
            Buka Halaman Verifikasi QR GOR →
          </button>
        </div>
      </div>
    )
  }

  // GATE 3: Profile incomplete
  if (!currentUser.profile_completed) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#FDE68A] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#FEF3C7] text-[#B45309]">
            <UserCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#111318]">
            Lengkapi Profil Sebelum Booking
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5B6475]">
            Akun <strong>{currentUser.email}</strong> sudah aktif, namun Anda perlu melengkapi Nama
            Lengkap, NIM atau NIP, Jurusan atau Unit, dan No. HP agar Petugas GOR bisa memverifikasi QR Anda.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className="mt-6 rounded-md bg-[#111318] px-6 py-2.5 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white"
          >
            Lengkapi Profil Sekarang →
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-[#E2E8F0] pb-5">
        <span className="font-mono-code text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
          Reservasi 1 Lapangan Serbaguna · Anti Double-Booking
        </span>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111318] sm:text-3xl">
          Booking {court.name}
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">
          Pemesan: <strong>{currentUser.full_name}</strong> · {currentUser.identifier} ·{' '}
          {currentUser.department}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left 7 Cols: Mode Olahraga + Tanggal + Slot Jam */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Pilih Mode Olahraga (untuk 1 Lapangan Serbaguna) */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <h2 className="text-sm font-extrabold text-[#111318]">
              1. Pilih Mode Olahraga
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Petugas GOR akan menyiapkan perlengkapan ring, gawang, atau net sesuai mode pilihan Anda.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SPORT_MODES.map((m) => {
                const active = m.id === selectedMode
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`group relative h-24 overflow-hidden rounded-md border text-left transition ${
                      active
                        ? 'border-[#111318] ring-2 ring-[#111318] ring-offset-1'
                        : 'border-[#CBD5E1] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={m.photo}
                      alt={m.label}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111318]/90 via-[#111318]/35 to-transparent" />
                    <div className="absolute inset-x-2.5 bottom-2">
                      <p className="text-xs font-extrabold text-white">{m.shortLabel}</p>
                      <p className="text-[10px] text-white/75">{m.capacity}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Step 2: Pilih Tanggal & Slot 1 Jam */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-[#111318]">
                  2. Pilih Tanggal dan Slot Jam 06:00–19:00 WIB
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
                className="font-mono-code rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#111318]"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {slots.map((slot) => {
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
                    className={`flex flex-col items-start rounded-md border px-3 py-2.5 text-left transition ${
                      picked
                        ? 'border-[#111318] bg-[#111318] text-white'
                        : clickable
                          ? 'border-[#CBD5E1] bg-white text-[#111318] hover:border-[#0E74D8]'
                          : slot.state === 'my_booking'
                            ? 'cursor-not-allowed border-[#0E74D8]/30 bg-[#EBF5FF] text-[#0B4F96]'
                            : 'cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]'
                    }`}
                  >
                    <span className="font-mono-code text-xs font-bold">{slot.label}</span>
                    <span
                      className={`mt-0.5 text-[10px] font-semibold ${
                        picked
                          ? 'text-[#D4FF3F]'
                          : clickable
                            ? 'text-[#15803D]'
                            : ''
                      }`}
                    >
                      {picked
                        ? 'Dipilih ✓'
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
        </div>

        {/* Right 5 Cols: Ringkasan Reservasi & Real Scannable QR E-Receipt */}
        <div className="lg:col-span-5">
          {confirmed ? (
            <div className="rounded-lg border border-[#111318]/20 bg-[#111318] p-6 text-white shadow-md">
              <span className="inline-flex items-center gap-1.5 rounded bg-[#14532D] px-2.5 py-1 text-[11px] font-bold text-[#86EFAC]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Reservasi Terkonfirmasi
              </span>

              <div className="mt-5 flex flex-col items-center rounded-md bg-white p-5 text-[#111318]">
                <QRCodeSVG ref={qrRef} value={confirmed.booking_code} size={172} level="M" />
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="font-mono-code text-base font-extrabold tracking-tight text-[#111318]">
                    {confirmed.booking_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(confirmed.booking_code)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1600)
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] px-2 py-0.5 text-[10px] font-bold text-[#334155] hover:border-[#111318]"
                  >
                    {copied ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Disalin' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSvgAsPng(qrRef.current, `QR-${confirmed.booking_code}.png`)}
                    className="inline-flex items-center gap-1 rounded bg-[#111318] px-2 py-0.5 text-[10px] font-bold text-[#D4FF3F] hover:bg-[#0E74D8] hover:text-white"
                  >
                    <Download className="h-3 w-3" />
                    <span>Unduh QR</span>
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/60">Lapangan</span>
                  <span className="font-bold">Lapangan Serbaguna GOR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Mode Olahraga</span>
                  <span className="font-bold text-[#D4FF3F]">
                    {getSportModeMeta(confirmed.sport_mode).label}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Tanggal &amp; Jam</span>
                  <span className="font-mono-code font-bold">
                    {confirmed.booking_date} · {formatSlotRange(confirmed.slot_hour)} WIB
                  </span>
                </div>
              </div>

              {/* 15-Minute Check-In Reminder */}
              <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[#D4FF3F]/30 bg-[#D4FF3F]/10 p-3 text-xs text-[#F7FEE7]">
                <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#D4FF3F]" />
                <span>
                  <strong>Pengingat Check-In 15 Menit:</strong> Harap tiba di GOR pukul{' '}
                  <strong className="font-mono-code">{formatCheckInTime(confirmed.slot_hour)}</strong>{' '}
                  untuk scan QR ke Petugas Lapangan GOR.
                </span>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('riwayat')}
                  className="flex-1 rounded-md bg-[#D4FF3F] py-2.5 text-xs font-extrabold text-[#111318]"
                >
                  Lihat di Halaman Riwayat
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="rounded-md border border-white/20 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Pesan Lagi
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <span className="font-mono-code text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
                Ringkasan Reservasi
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#111318]">{court.name}</h2>

              <div className="mt-4 overflow-hidden rounded-md border border-[#E2E8F0]">
                <img
                  src={activeModeMeta.photo}
                  alt={activeModeMeta.label}
                  className="h-36 w-full object-cover"
                />
                <div className="bg-[#F8FAFC] p-3">
                  <div className="text-xs font-extrabold text-[#111318]">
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
                  <span className="font-mono-code font-bold text-[#111318]">{selectedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Jam Main</span>
                  <span className="font-mono-code font-bold text-[#111318]">
                    {selectedHour !== null ? `${formatSlotRange(selectedHour)} WIB` : 'Belum dipilih'}
                  </span>
                </div>
                {selectedHour !== null && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Batas Check-In 15 Menit</span>
                    <span className="font-mono-code font-bold text-[#0E74D8]">
                      {formatCheckInTime(selectedHour)}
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
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-[#111318] py-3 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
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
