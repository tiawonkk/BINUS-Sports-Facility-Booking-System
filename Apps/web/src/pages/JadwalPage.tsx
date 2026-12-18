import React, { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, QrCode, Wrench } from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type {
  BookingRecord,
  ComputedSlot,
  MultipurposeCourt,
  ScheduleOverride,
  UserAccount,
} from '../types'
import {
  completeBookingBilling,
  computeCourtSlots,
  formatDateISO,
  verifyAndCheckInBooking,
} from '../lib/store'
import { Count } from '../components/Count'

interface JadwalPageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount | null
  selectedDate: string
  onSelectDate: (iso: string) => void
  onPickSlotToBook: (dateISO: string, hour: number) => void
  onRefreshData?: () => Promise<void>
  onOpenVerifyCode?: (code: string) => void
}

const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function describeSlot(slot: ComputedSlot): { text: string; tone: string } {
  const mode = slot.booking ? getSportModeMeta(slot.booking.sport_mode).label : ''
  switch (slot.state) {
    case 'available':
      return { text: 'Kosong, bisa untuk semua mode', tone: 'text-ok' }
    case 'my_booking':
      return { text: `${mode} · pesananmu`, tone: 'text-accent-ink' }
    case 'checked_in':
      return { text: `${mode} · sedang dipakai`, tone: 'text-ink-2' }
    case 'booked':
      return { text: `${mode} · dipesan ${slot.booking?.user_name ?? ''}`.trim(), tone: 'text-ink-2' }
    case 'maintenance':
      return { text: `Perawatan · ${slot.maintenanceReason ?? ''}`, tone: 'text-bad' }
    default:
      return { text: 'Sudah lewat', tone: 'text-ink-3' }
  }
}

export const JadwalPage: React.FC<JadwalPageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  selectedDate,
  onSelectDate,
  onPickSlotToBook,
  onRefreshData,
  onOpenVerifyCode,
}) => {
  const isVerifier = currentUser?.role === 'gor_verifier'
  const today = useMemo(() => new Date(), [])
  const todayISO = formatDateISO(today)

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const quickDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
        return {
          iso: formatDateISO(d),
          dayName: i === 0 ? 'Hari ini' : i === 1 ? 'Besok' : DAY_SHORT[d.getDay()],
          dayNum: d.getDate(),
        }
      }),
    [today],
  )

  const slots = useMemo(
    () => computeCourtSlots(court, selectedDate, bookings, overrides, currentUser?.id ?? null),
    [court, selectedDate, bookings, overrides, currentUser?.id],
  )

  const availableCount = slots.filter((s) => s.state === 'available').length
  const occupiedCount = slots.filter(
    (s) => s.state === 'booked' || s.state === 'my_booking' || s.state === 'checked_in',
  ).length

  const groups = useMemo(
    () => [
      { title: 'Pagi', range: '06:00–11:00', items: slots.filter((s) => s.hour < 11) },
      { title: 'Siang', range: '11:00–15:00', items: slots.filter((s) => s.hour >= 11 && s.hour < 15) },
      { title: 'Sore', range: '15:00–19:00', items: slots.filter((s) => s.hour >= 15) },
    ],
    [slots],
  )

  const handleVerifyInline = async (booking: BookingRecord) => {
    if (!currentUser) return
    setBusyBookingId(booking.id)
    setFeedback(null)
    const res = await verifyAndCheckInBooking({
      bookingId: booking.id,
      verifierId: currentUser.id,
    })
    setBusyBookingId(null)
    if (!res.ok) {
      setFeedback({ kind: 'err', text: res.error })
      return
    }
    setFeedback({
      kind: 'ok',
      text: `${booking.user_name} (${booking.user_identifier}) berhasil diverifikasi untuk jam ${booking.slot_hour}:00.`,
    })
    await onRefreshData?.()
  }

  const handleCompleteInline = async (booking: BookingRecord) => {
    if (!currentUser) return
    setBusyBookingId(booking.id)
    setFeedback(null)
    const res = await completeBookingBilling({
      bookingId: booking.id,
      verifierId: currentUser.id,
    })
    setBusyBookingId(null)
    if (!res.ok) {
      setFeedback({ kind: 'err', text: res.error })
      return
    }
    setFeedback({
      kind: 'ok',
      text: `Sesi ${booking.user_name} (${booking.booking_code}) ditandai selesai.`,
    })
    await onRefreshData?.()
  }

  return (
    <div className="wrap pt-10 pb-20 md:pt-14">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
            Jadwal lapangan
          </h1>
          <p className="mt-2 max-w-[640px] text-[17px] leading-relaxed text-ink-2">
            Buka <span className="mono text-[15px] text-ink">06:00–19:00</span> WIB.{' '}
            {isVerifier
              ? 'Lihat nama, NIM, dan akun pemesan pada setiap jam terisi untuk verifikasi.'
              : 'Satu pesanan memakai seluruh lapangan selama 1 jam.'}
          </p>
        </div>

        <dl className="flex gap-8">
          <div>
            <dt className="text-sm text-ink-3">Kosong</dt>
            <dd className="mono text-[32px] leading-none text-ok"><Count value={availableCount} /></dd>
          </div>
          <div>
            <dt className="text-sm text-ink-3">Terisi</dt>
            <dd className="mono text-[32px] leading-none text-ink"><Count value={occupiedCount} /></dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 flex flex-col justify-between gap-4 border-y border-line py-4 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {quickDays.map((d) => {
            const active = d.iso === selectedDate
            return (
              <button
                key={d.iso}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(d.iso)}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,border-color] duration-150 ${
                  active
                    ? 'bg-ink text-white'
                    : 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                <span>{d.dayName}</span>
                <span className={`mono text-[13px] ${active ? 'text-white/70' : 'text-ink-3'}`}>
                  {d.dayNum}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="jadwal-date" className="text-sm text-ink-3">
            Tanggal lain
          </label>
          <input
            id="jadwal-date"
            type="date"
            min={todayISO}
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="field mono h-10 w-auto text-sm"
          />
        </div>
      </div>

      {court.status !== 'active' && (
        <div className="notice mt-6 bg-bad-soft text-bad">
          <Wrench className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
          <span>
            Lapangan sedang dalam perawatan. {court.maintenance_note || 'Perawatan rutin GOR'}
          </span>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={`notice mt-6 ${
            feedback.kind === 'ok' ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
          ) : (
            <AlertCircle className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="mt-10 space-y-10">
        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`sesi-${group.title}`}>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id={`sesi-${group.title}`} className="text-[20px] font-medium text-ink">
                {group.title}
              </h2>
              <span className="mono text-[13px] text-ink-3">{group.range} WIB</span>
            </div>

            <ul className="card divide-y divide-line overflow-hidden">
              {group.items.map((slot) => {
                const isAvailable = slot.state === 'available'
                const booking = slot.booking
                const { text, tone } = describeSlot(slot)
                const modeLabel = booking ? getSportModeMeta(booking.sport_mode).label : ''
                const isBusy = booking ? busyBookingId === booking.id : false

                return (
                  <li
                    key={slot.hour}
                    className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                      slot.state === 'my_booking' ? 'bg-accent-soft/50' : ''
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-6 gap-y-1.5 sm:items-center">
                      <span
                        className={`mono w-32 shrink-0 text-[15px] ${slot.state === 'past' ? 'text-ink-3' : 'text-ink'}`}
                      >
                        {slot.label}
                      </span>

                      {isVerifier && booking ? (
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-medium text-ink">
                              {booking.user_name}
                            </span>
                            <span className="mono rounded-md bg-sunk px-2 py-0.5 text-[12px] text-ink-2">
                              NIM {booking.user_identifier}
                            </span>
                            <span
                              className={`chip h-6 px-2.5 text-[12px] ${
                                booking.status === 'checked_in'
                                  ? 'bg-ok-soft text-ok'
                                  : 'bg-accent-soft text-accent-ink'
                              }`}
                            >
                              {modeLabel} ·{' '}
                              {booking.status === 'checked_in'
                                ? 'Terverifikasi'
                                : 'Menunggu verifikasi'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-3">
                            {booking.user_email && (
                              <span className="mono text-[12px] text-ink-2">
                                {booking.user_email}
                              </span>
                            )}
                            {booking.user_department && <span>{booking.user_department}</span>}
                            {booking.user_phone && (
                              <span className="mono text-[12px]">{booking.user_phone}</span>
                            )}
                            <span className="mono text-[12px] text-ink-3">
                              Kode {booking.booking_code}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <span className={`text-[15px] ${tone}`}>{text}</span>
                      )}
                    </div>

                    {isVerifier && booking ? (
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {onOpenVerifyCode && (
                          <button
                            type="button"
                            onClick={() => onOpenVerifyCode(booking.booking_code)}
                            className="btn btn-secondary btn-sm flex-1 sm:flex-none"
                          >
                            <QrCode className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Detail QR</span>
                          </button>
                        )}
                        {booking.status === 'active' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleVerifyInline(booking)}
                            className="btn btn-accent btn-sm flex-1 sm:flex-none"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            )}
                            <span>{isBusy ? 'Memproses...' : 'Verifikasi'}</span>
                          </button>
                        ) : booking.status === 'checked_in' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCompleteInline(booking)}
                            className="btn btn-primary btn-sm flex-1 sm:flex-none"
                          >
                            {isBusy && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                            )}
                            <span>{isBusy ? 'Menyimpan...' : 'Selesaikan'}</span>
                          </button>
                        ) : null}
                      </div>
                    ) : isAvailable && !isVerifier ? (
                      <button
                        type="button"
                        onClick={() => onPickSlotToBook(selectedDate, slot.hour)}
                        className="btn btn-secondary btn-sm w-full sm:w-auto"
                      >
                        Pesan jam ini
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
