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
        <div className="rounded-xl border border-[#E6E5E0] bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#0057FF]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
            Masuk atau daftar terlebih dahulu.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57564F]">
            Untuk memesan <strong>Lapangan Serbaguna GOR BINUS @Malang</strong>, masuk ke akun
            sivitas lalu lengkapi profil agar tiket QR bisa diverifikasi petugas lapangan.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="h-11 rounded-lg bg-[#0057FF] px-5 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98]"
            >
              Masuk atau Daftar
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="h-11 rounded-lg border border-[#E6E5E0] bg-white px-5 text-xs font-semibold text-[#111111] transition duration-150 hover:border-[#111111] active:scale-[0.98]"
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
        <div className="rounded-xl border border-[#E6E5E0] bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#111111] text-white">
            <QrCode className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
            Akun Petugas Lapangan GOR.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57564F]">
            Akun <strong>{currentUser.email}</strong> bertugas memverifikasi dan memindai QR
            peserta di GOR. Buka halaman Verifikasi QR untuk mulai bertugas.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('verifikasi')}
            className="mt-6 h-11 rounded-lg bg-[#0057FF] px-5 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98]"
          >
            Buka Verifikasi QR GOR →
          </button>
        </div>
      </div>
    )
  }

  // GATE 3: Profile incomplete
  if (!currentUser.profile_completed) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-[#E6E5E0] bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309]">
            <UserCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
            Lengkapi profil sebelum memesan.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57564F]">
            Isi Nama Lengkap, NIM atau NIP, Jurusan atau Unit, dan nomor HP aktif agar petugas GOR
            bisa mencocokkan QR tiket saat check-in.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className="mt-6 h-11 rounded-lg bg-[#0057FF] px-5 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98]"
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

  const handleShareWhatsApp = (bk: BookingRecord) => {
    const modeLabel = getSportModeMeta(bk.sport_mode).label
    const text = `Jadwal main GOR BINUS @Malang udah aman!%0A%0ALapangan: Lapangan Serbaguna%0AMode: ${encodeURIComponent(modeLabel)}%0ATanggal: ${bk.booking_date}%0AJam: ${formatSlotRange(bk.slot_hour)} WIB%0AKode Booking: ${bk.booking_code}%0A%0AHarap kumpul 15 menit sebelum mulai (${formatCheckInTime(bk.slot_hour)}) untuk check-in QR.`
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-[#E6E5E0] pb-6">
        <div className="font-mono-code text-[11px] font-semibold text-[#0057FF] uppercase">
          Reservasi 1 Lapangan Serbaguna
        </div>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Booking {court.name}
        </h1>
        <p className="mt-1.5 text-xs text-[#57564F]">
          Pemesan: <strong className="text-[#111111]">{currentUser.full_name}</strong> ·{' '}
          <span className="font-mono-code">{currentUser.identifier}</span> ·{' '}
          {currentUser.department}
        </p>
      </div>

      {/* Asymmetric 7:5 Booking Workspace (Jakob's Law: Picker Left, Sticky Summary Right) */}
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Sport Mode */}
          <div className="rounded-xl border border-[#E6E5E0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111111]">1. Pilih mode olahraga</h2>
              <span className="font-mono-code text-[11px] text-[#85847C]">4 MODE</span>
            </div>
            <p className="mt-1 text-xs text-[#57564F]">
              Petugas menyiapkan ring, gawang, atau net sesuai mode yang kamu pilih.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SPORT_MODES.map((m) => {
                const active = m.id === selectedMode
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`flex flex-col items-start rounded-lg border p-3 text-left transition duration-150 active:scale-[0.98] ${
                      active
                        ? 'border-[#0057FF] bg-[#EEF4FF] text-[#111111]'
                        : 'border-[#E6E5E0] bg-[#F9F9F8] text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    <span className="text-xs font-bold">{m.shortLabel}</span>
                    <span className="font-mono-code mt-1 text-[10px] text-[#57564F]">
                      {m.capacity}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Step 2: Date & Grouped Time Slots */}
          <div className="rounded-xl border border-[#E6E5E0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E5E0] pb-4">
              <div>
                <h2 className="text-sm font-bold text-[#111111]">
                  2. Pilih tanggal dan slot 1 jam
                </h2>
                <p className="mt-0.5 text-xs text-[#57564F]">
                  Slot yang sudah dipesan cabang lain otomatis terkunci.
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
                className="font-mono-code h-9 rounded-lg border border-[#E6E5E0] bg-[#F9F9F8] px-3 text-xs font-semibold text-[#111111]"
              />
            </div>

            <div className="mt-5 space-y-5">
              {slotGroups.map((group) => (
                <div key={group.label}>
                  <div className="mb-2 text-[11px] font-semibold text-[#57564F]">
                    Sesi {group.label}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                          className={`flex h-14 flex-col items-start justify-center rounded-lg border px-3 text-left transition duration-150 ${
                            picked
                              ? 'border-[#0057FF] bg-[#0057FF] text-white active:scale-[0.98]'
                              : clickable
                                ? 'border-[#E6E5E0] bg-white text-[#111111] hover:border-[#0057FF] hover:bg-[#EEF4FF] active:scale-[0.98]'
                                : slot.state === 'my_booking'
                                  ? 'cursor-not-allowed border-[#0057FF]/30 bg-[#EEF4FF] text-[#0057FF]'
                                  : 'cursor-not-allowed border-transparent bg-[#F2F1EC] text-[#85847C]'
                          }`}
                        >
                          <span className="font-mono-code text-xs font-bold">{slot.label}</span>
                          <span
                            className={`mt-0.5 text-[10px] font-medium ${
                              picked
                                ? 'text-white/90'
                                : clickable
                                  ? 'text-[#15803D]'
                                  : ''
                            }`}
                          >
                            {picked
                              ? 'Dipilih ✓'
                              : clickable
                                ? 'Kosong'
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
            <div className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-white">
              <div className="border-b border-[#E6E5E0] bg-[#111111] p-5 text-white">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A]/20 px-2.5 py-1 text-[11px] font-semibold text-[#86EFAC]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Tiket Resmi Terbit</span>
                </div>
                <div className="mt-3 text-lg font-extrabold tracking-tight">
                  {court.name} · {getSportModeMeta(confirmed.sport_mode).shortLabel}
                </div>
                <div className="font-mono-code mt-1 text-xs text-white/75">
                  {confirmed.booking_date} · {formatSlotRange(confirmed.slot_hour)} WIB
                </div>
              </div>

              <div className="flex flex-col items-center border-b border-dashed border-[#E6E5E0] p-6">
                <QRCodeSVG ref={qrRef} value={confirmed.booking_code} size={172} level="M" />
                <div className="font-mono-code mt-4 text-base font-bold tracking-tight text-[#111111]">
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
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E6E5E0] bg-white px-2.5 text-[11px] font-semibold text-[#111111] transition hover:border-[#111111]"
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
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#111111] px-2.5 text-[11px] font-semibold text-white transition hover:bg-[#0057FF]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(confirmed)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E6E5E0] bg-[#F9F9F8] px-2.5 text-[11px] font-semibold text-[#111111] transition hover:border-[#111111]"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#0057FF]" />
                    <span>Bagikan ke WA Tim</span>
                  </button>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start gap-2.5 rounded-lg border border-[#E6E5E0] bg-[#F9F9F8] p-3 text-xs text-[#57564F]">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[#0057FF]" />
                  <span>
                    Check-in dibuka 15 menit sebelum mulai pada pukul{' '}
                    <strong className="font-mono-code text-[#111111]">
                      {formatCheckInTime(confirmed.slot_hour)}
                    </strong>
                    . Tunjukkan QR ini ke Petugas GOR.
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('riwayat')}
                    className="h-10 flex-1 rounded-lg bg-[#0057FF] text-xs font-semibold text-white transition hover:bg-[#0043C7] active:scale-[0.98]"
                  >
                    Lihat di Riwayat
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="h-10 rounded-lg border border-[#E6E5E0] bg-white px-4 text-xs font-semibold text-[#111111] transition hover:border-[#111111]"
                  >
                    Pesan Lagi
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E6E5E0] bg-white p-6">
              <div className="font-mono-code text-[11px] font-semibold text-[#85847C] uppercase">
                Ringkasan Reservasi
              </div>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#111111]">
                {court.name}
              </h2>

              <div className="mt-4 overflow-hidden rounded-lg border border-[#E6E5E0]">
                <img
                  src={activeModeMeta.photo}
                  alt={activeModeMeta.label}
                  className="h-32 w-full object-cover"
                />
                <div className="border-t border-[#E6E5E0] bg-[#F9F9F8] p-3">
                  <div className="text-xs font-bold text-[#111111]">
                    {activeModeMeta.label} · {activeModeMeta.capacity}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#57564F]">
                    {activeModeMeta.equipment}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#E6E5E0] pt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#57564F]">Tanggal</span>
                  <span className="font-mono-code font-semibold text-[#111111]">
                    {selectedDate}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#57564F]">Jam Main</span>
                  <span className="font-mono-code font-semibold text-[#111111]">
                    {selectedHour !== null
                      ? `${formatSlotRange(selectedHour)} WIB`
                      : 'Belum dipilih'}
                  </span>
                </div>
                {selectedHour !== null && (
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">Batas Check-In 15 Menit</span>
                    <span className="font-mono-code font-semibold text-[#0057FF]">
                      {formatCheckInTime(selectedHour)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#57564F]">Biaya Sivitas</span>
                  <span className="font-mono-code font-bold text-[#15803D]">Rp 0</span>
                </div>
              </div>

              {errorMsg && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={selectedHour === null || submitting}
                onClick={handleConfirmBooking}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0057FF] text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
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
      {/* Mobile Sticky Bottom Confirm Bar (Fitts's Law — visible on < lg when a slot is picked) */}
      {!confirmed && selectedHour !== null && (
        <div className="fixed inset-x-0 bottom-[60px] z-40 border-t border-[#E6E5E0] bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#111111]">
                {activeModeMeta.shortLabel} · {formatSlotRange(selectedHour)} WIB
              </div>
              <div className="font-mono-code text-[11px] text-[#57564F]">{selectedDate} · Rp 0</div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-[#0057FF] px-4 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98] disabled:opacity-45"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{submitting ? 'Memproses...' : 'Konfirmasi QR'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
