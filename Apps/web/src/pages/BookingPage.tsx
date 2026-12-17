import React, { useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  AlertCircle,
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
  ComputedSlot,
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

function slotStatus(slot: ComputedSlot): string {
  switch (slot.state) {
    case 'available':
      return 'Kosong'
    case 'my_booking':
      return 'Pesananmu'
    case 'checked_in':
      return 'Dipakai'
    case 'maintenance':
      return 'Perawatan'
    case 'past':
      return 'Lewat'
    default:
      return 'Terisi'
  }
}

/** Centered prompt used for the three gates before the booking form */
const Gate: React.FC<{
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  actions: React.ReactNode
}> = ({ icon, title, children, actions }) => (
  <div className="wrap py-16 md:py-24">
    <div className="card mx-auto max-w-[560px] p-8 sm:p-10">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sunk text-ink">{icon}</div>
      <h1 className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">{title}</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{children}</p>
      <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
    </div>
  </div>
)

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

  if (!currentUser) {
    return (
      <Gate
        icon={<Lock className="h-5 w-5" strokeWidth={1.5} />}
        title="Masuk dulu untuk memesan"
        actions={
          <>
            <button type="button" onClick={() => onNavigate('auth')} className="btn btn-primary">
              Masuk atau daftar
            </button>
            <button type="button" onClick={() => onNavigate('jadwal')} className="btn btn-secondary">
              Lihat jadwal
            </button>
          </>
        }
      >
        Pesanan memakai akun sivitas dan profil yang lengkap, supaya petugas bisa mencocokkan QR
        tiketmu saat check-in.
      </Gate>
    )
  }

  if (currentUser.role === 'gor_verifier') {
    return (
      <Gate
        icon={<QrCode className="h-5 w-5" strokeWidth={1.5} />}
        title="Akun ini untuk petugas GOR"
        actions={
          <button type="button" onClick={() => onNavigate('verifikasi')} className="btn btn-primary">
            Buka verifikasi QR
          </button>
        }
      >
        Akun <span className="font-medium text-ink">{currentUser.email}</span> dipakai untuk memindai
        dan memverifikasi QR, bukan untuk memesan lapangan.
      </Gate>
    )
  }

  if (!currentUser.profile_completed) {
    return (
      <Gate
        icon={<UserCheck className="h-5 w-5" strokeWidth={1.5} />}
        title="Lengkapi profil sebelum memesan"
        actions={
          <button type="button" onClick={() => onNavigate('profil')} className="btn btn-primary">
            Lengkapi profil
          </button>
        }
      >
        Isi nama, NIM atau NIP, jurusan atau unit, dan nomor HP. Petugas GOR memakai data ini untuk
        mencocokkan QR tiket saat check-in.
      </Gate>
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
    const lines = [
      'Lapangan BeeSports @Malang sudah dipesan',
      '',
      `Mode: ${modeLabel}`,
      `Tanggal: ${bk.booking_date}`,
      `Jam: ${formatSlotRange(bk.slot_hour)} WIB`,
      `Kode: ${bk.booking_code}`,
      '',
      `Kumpul jam ${formatCheckInTime(bk.slot_hour)} untuk check-in QR.`,
    ]
    window.open(
      `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className="wrap pt-10 pb-28 md:pt-14 md:pb-20">
      <div>
        <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
          Pesan lapangan
        </h1>
        <p className="mt-2 text-[16px] text-ink-2">
          Atas nama <span className="font-medium text-ink">{currentUser.full_name}</span> ·{' '}
          <span className="mono text-[14px]">{currentUser.identifier}</span>
          {currentUser.department ? ` · ${currentUser.department}` : ''}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="card p-5 sm:p-6" aria-labelledby="pilih-mode">
            <h2 id="pilih-mode" className="text-[18px] font-medium text-ink">
              Mode
            </h2>
            <p className="mt-1 text-[15px] text-ink-3">
              Petugas menyiapkan ring, gawang, atau net sesuai pilihanmu.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SPORT_MODES.map((m) => {
                const active = m.id === selectedMode
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectMode(m.id)}
                    className={`flex flex-col items-start rounded-xl border px-4 py-3 text-left transition-[border-color,background-color] duration-150 ${
                      active
                        ? 'border-ink bg-ink text-white'
                        : 'border-line-strong bg-surface text-ink hover:border-ink'
                    }`}
                  >
                    <span className="text-[15px] font-medium">{m.label}</span>
                    <span className={`mt-0.5 text-[13px] ${active ? 'text-white/70' : 'text-ink-3'}`}>
                      {m.capacity}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="pilih-jam">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <h2 id="pilih-jam" className="text-[18px] font-medium text-ink">
                  Tanggal dan jam
                </h2>
                <p className="mt-1 text-[15px] text-ink-3">Jam yang sudah dipesan otomatis terkunci.</p>
              </div>
              <input
                type="date"
                aria-label="Tanggal main"
                min={todayISO}
                value={selectedDate}
                onChange={(e) => {
                  onSelectDate(e.target.value)
                  setSelectedHour(null)
                  setErrorMsg(null)
                }}
                className="field mono h-10 w-auto text-sm"
              />
            </div>

            <div className="mt-5 space-y-5">
              {slotGroups.map((group) => (
                <div key={group.label}>
                  <div className="mb-2 text-sm text-ink-3">{group.label}</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {group.items.map((slot) => {
                      const picked = selectedHour === slot.hour
                      const clickable = slot.state === 'available'
                      return (
                        <button
                          key={slot.hour}
                          type="button"
                          disabled={!clickable}
                          aria-pressed={picked}
                          onClick={() => {
                            setSelectedHour(slot.hour)
                            setConfirmed(null)
                            setErrorMsg(null)
                          }}
                          className={`flex h-16 flex-col items-start justify-center rounded-xl border px-4 text-left transition-[border-color,background-color] duration-150 ${
                            picked
                              ? 'border-ink bg-ink text-white'
                              : clickable
                                ? 'border-line-strong bg-surface text-ink hover:border-ink'
                                : slot.state === 'my_booking'
                                  ? 'border-transparent bg-accent-soft text-accent-ink'
                                  : 'border-transparent bg-sunk text-ink-3'
                          }`}
                        >
                          <span className="mono text-[15px]">{slot.label}</span>
                          <span
                            className={`mt-0.5 text-[13px] ${
                              picked ? 'text-white/70' : clickable ? 'text-ok' : ''
                            }`}
                          >
                            {picked ? 'Dipilih' : slotStatus(slot)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:col-span-5">
          {confirmed ? (
            <div className="card overflow-hidden">
              <div className="bg-ink p-6 text-white">
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <CheckCircle2 className="h-4 w-4 text-white" strokeWidth={1.5} />
                  Tiket terbit
                </div>
                <div className="mt-3 text-[22px] font-semibold tracking-[-0.01em]">
                  {getSportModeMeta(confirmed.sport_mode).label}
                </div>
                <div className="mono mt-1 text-sm text-white/70">
                  {confirmed.booking_date} · {formatSlotRange(confirmed.slot_hour)} WIB
                </div>
              </div>

              <div className="flex flex-col items-center border-b border-dashed border-line-strong p-6">
                <div className="rounded-2xl border border-line p-3">
                  <QRCodeSVG ref={qrRef} value={confirmed.booking_code} size={168} level="M" />
                </div>
                <div className="mono mt-4 text-[17px] text-ink">{confirmed.booking_code}</div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(confirmed.booking_code)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1600)
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-ok" strokeWidth={1.5} />
                    ) : (
                      <Copy className="h-4 w-4" strokeWidth={1.5} />
                    )}
                    {copied ? 'Tersalin' : 'Salin kode'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSvgAsPng(qrRef.current, `QR-${confirmed.booking_code}.png`)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                    Unduh QR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(confirmed)}
                    className="btn btn-secondary btn-sm"
                  >
                    <Share2 className="h-4 w-4" strokeWidth={1.5} />
                    Kirim ke WhatsApp
                  </button>
                </div>
              </div>

              <div className="p-6">
                <p className="text-[15px] leading-relaxed text-ink-2">
                  Check-in mulai{' '}
                  <span className="mono text-ink">{formatCheckInTime(confirmed.slot_hour)}</span>.
                  Tunjukkan QR ini ke petugas GOR.
                </p>
                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('riwayat')}
                    className="btn btn-primary flex-1"
                  >
                    Lihat di riwayat
                  </button>
                  <button type="button" onClick={() => setConfirmed(null)} className="btn btn-secondary">
                    Pesan lagi
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card p-6">
              <h2 className="text-[18px] font-medium text-ink">Ringkasan</h2>

              <div className="mt-4 flex items-center gap-4">
                <img
                  src={activeModeMeta.photo}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
                <div>
                  <div className="text-[16px] font-medium text-ink">
                    {activeModeMeta.label} · {activeModeMeta.capacity}
                  </div>
                  <div className="mt-0.5 text-sm text-ink-3">{activeModeMeta.equipment}</div>
                </div>
              </div>

              <dl className="mt-5 space-y-3 border-t border-line pt-5 text-[15px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Tanggal</dt>
                  <dd className="mono text-ink">{selectedDate}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Jam main</dt>
                  <dd className={selectedHour !== null ? 'mono text-ink' : 'text-ink-3'}>
                    {selectedHour !== null ? `${formatSlotRange(selectedHour)} WIB` : 'Belum dipilih'}
                  </dd>
                </div>
                {selectedHour !== null && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-3">Check-in mulai</dt>
                    <dd className="mono text-accent-ink">{formatCheckInTime(selectedHour)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-3">Biaya sivitas</dt>
                  <dd className="mono text-ink">Rp 0</dd>
                </div>
              </dl>

              {errorMsg && (
                <div className="notice mt-5 bg-bad-soft text-bad">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={selectedHour === null || submitting}
                onClick={handleConfirmBooking}
                className="btn btn-primary mt-6 w-full"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                {submitting ? 'Mengunci jam' : 'Konfirmasi dan terbitkan QR'}
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Phones: confirm bar above the bottom navigation once a slot is picked */}
      {!confirmed && selectedHour !== null && (
        <div className="fixed inset-x-0 bottom-[68px] z-40 border-t border-line bg-ground/95 px-5 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[15px] font-medium text-ink">
                {activeModeMeta.label} · <span className="mono">{formatSlotRange(selectedHour)}</span>
              </div>
              <div className="mono text-[13px] text-ink-3">{selectedDate} · Rp 0</div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="btn btn-primary"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
              {submitting ? 'Memproses' : 'Konfirmasi'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
