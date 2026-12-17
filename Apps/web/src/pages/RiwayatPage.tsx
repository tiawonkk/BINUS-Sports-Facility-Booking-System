import React, { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Bell, CheckCircle2, ClipboardList, Lock, QrCode } from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type { BookingRecord, PageRoute, UserAccount } from '../types'
import { cancelReservation, formatSlotRange, getCheckInReminderInfo } from '../lib/store'

interface RiwayatPageProps {
  bookings: BookingRecord[]
  currentUser: UserAccount | null
  onBookingCancelled: (bookingId: string) => void
  onNavigate: (page: PageRoute) => void
}

type Filter = 'all' | 'active' | 'checked_in' | 'completed' | 'cancelled'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'active', label: 'Aktif' },
  { id: 'checked_in', label: 'Sedang main' },
  { id: 'completed', label: 'Selesai' },
  { id: 'cancelled', label: 'Batal' },
]

const STATUS: Record<string, { label: string; tone: string }> = {
  active: { label: 'Menunggu check-in', tone: 'bg-accent-soft text-accent-ink' },
  checked_in: { label: 'Sedang main', tone: 'bg-ok-soft text-ok' },
  completed: { label: 'Selesai', tone: 'bg-sunk text-ink-2' },
  cancelled: { label: 'Dibatalkan', tone: 'bg-bad-soft text-bad' },
}

export const RiwayatPage: React.FC<RiwayatPageProps> = ({
  bookings,
  currentUser,
  onBookingCancelled,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<Filter>('all')
  const [expandedQrId, setExpandedQrId] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  )

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  if (!currentUser) {
    return (
      <div className="wrap py-16 md:py-24">
        <div className="card mx-auto max-w-[560px] p-8 sm:p-10">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sunk text-ink">
            <Lock className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <h1 className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            Masuk untuk melihat tiketmu
          </h1>
          <p className="mt-2 text-[16px] leading-relaxed text-ink-2">
            Riwayat pesanan, QR check-in, dan pengingat 15 menit sebelum main ada di akunmu.
          </p>
          <button type="button" onClick={() => onNavigate('auth')} className="btn btn-primary mt-8">
            Masuk atau daftar
          </button>
        </div>
      </div>
    )
  }

  const myBookings = bookings.filter((b) => b.user_id === currentUser.id)
  const filtered = myBookings.filter((b) => (filter === 'all' ? true : b.status === filter))

  const nextUpcoming = myBookings
    .filter((b) => b.status === 'active')
    .map((b) => ({ booking: b, info: getCheckInReminderInfo(b, now) }))
    .filter((x) => !x.info.isExpired)
    .sort((a, b) => a.info.startTime.getTime() - b.info.startTime.getTime())[0]

  const enableBrowserReminder = async () => {
    if (typeof Notification === 'undefined') return
    const perm = await Notification.requestPermission()
    setNotifStatus(perm)
    if (perm === 'granted' && nextUpcoming) {
      new Notification('Pengingat check-in BeeSports @Malang', {
        body: `${nextUpcoming.booking.booking_code}, ${formatSlotRange(nextUpcoming.booking.slot_hour)} WIB. Check-in mulai ${nextUpcoming.info.checkInDeadline}.`,
      })
    }
  }

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId)
    setCancelError(null)
    const res = await cancelReservation(bookingId)
    setCancellingId(null)
    if (res.ok) onBookingCancelled(bookingId)
    else setCancelError(res.error)
  }

  const minutesLeft = nextUpcoming?.info.minutesUntilStart ?? 0

  return (
    <div className="wrap pt-10 pb-28 md:pt-14 md:pb-20">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
          Riwayat pesanan
        </h1>
        <div className="segmented no-scrollbar max-w-full self-start overflow-x-auto md:self-auto" aria-label="Filter status">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className="shrink-0"
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {nextUpcoming && (
        <section
          className={`mt-8 flex flex-col justify-between gap-5 rounded-[20px] p-6 sm:flex-row sm:items-center ${
            nextUpcoming.info.isCheckInWindow ? 'bg-ink text-white' : 'card'
          }`}
        >
          <div>
            <h2 className="flex items-center gap-2 text-[18px] font-medium">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              {nextUpcoming.info.isCheckInWindow ? 'Waktunya check-in' : 'Jadwal berikutnya'}
            </h2>
            <p
              className={`mt-2 text-[15px] leading-relaxed ${
                nextUpcoming.info.isCheckInWindow ? 'text-white/75' : 'text-ink-2'
              }`}
            >
              {getSportModeMeta(nextUpcoming.booking.sport_mode).label} ·{' '}
              <span className="mono">
                {nextUpcoming.booking.booking_date} · {formatSlotRange(nextUpcoming.booking.slot_hour)}
              </span>{' '}
              WIB. Tunjukkan QR ke petugas mulai{' '}
              <span className="mono">{nextUpcoming.info.checkInDeadline}</span>
            </p>
            {minutesLeft > 0 && (
              <p
                className={`mono mt-2 text-[13px] ${
                  nextUpcoming.info.isCheckInWindow ? 'text-white/60' : 'text-ink-3'
                }`}
              >
                Mulai dalam {Math.floor(minutesLeft / 60)} jam {minutesLeft % 60} menit
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
              <button
                type="button"
                onClick={enableBrowserReminder}
                className={`btn btn-sm ${
                  nextUpcoming.info.isCheckInWindow
                    ? 'border border-white/25 text-white hover:border-white/60'
                    : 'btn-secondary'
                }`}
              >
                <Bell className="h-4 w-4" strokeWidth={1.5} />
                Nyalakan pengingat
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpandedQrId(nextUpcoming.booking.id)}
              className={`btn btn-sm ${
                nextUpcoming.info.isCheckInWindow ? 'bg-ground text-ink hover:bg-white' : 'btn-primary'
              }`}
            >
              <QrCode className="h-4 w-4" strokeWidth={1.5} />
              Tampilkan QR
            </button>
          </div>
        </section>
      )}

      {cancelError && (
        <p className="notice mt-6 bg-bad-soft text-bad" role="alert">
          {cancelError}
        </p>
      )}

      <div className="mt-8">
        {filtered.length === 0 ? (
          <div className="card px-6 py-14 text-center">
            <ClipboardList className="mx-auto h-6 w-6 text-ink-3" strokeWidth={1.5} />
            <h2 className="mt-4 text-[18px] font-medium text-ink">Belum ada pesanan di sini</h2>
            <p className="mt-1 text-[15px] text-ink-3">Pesananmu akan muncul di sini beserta QR tiketnya.</p>
            <button type="button" onClick={() => onNavigate('booking')} className="btn btn-primary mt-6">
              Pesan lapangan
            </button>
          </div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {filtered.map((bk) => {
              const modeMeta = getSportModeMeta(bk.sport_mode)
              const reminder = getCheckInReminderInfo(bk, now)
              const isExpanded = expandedQrId === bk.id
              const canCancel = bk.status === 'active' && reminder.minutesUntilStart > 0
              const status = STATUS[bk.status] ?? { label: bk.status, tone: 'bg-sunk text-ink-2' }

              return (
                <li key={bk.id}>
                  <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <img src={modeMeta.photo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[17px] font-medium text-ink">{modeMeta.label}</span>
                          <span className={`chip ${status.tone}`}>{status.label}</span>
                        </div>
                        <div className="mono mt-1 text-[13px] text-ink-3">
                          {bk.booking_date} · {formatSlotRange(bk.slot_hour)} WIB · {bk.booking_code}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(bk.status === 'active' || bk.status === 'checked_in') && (
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedQrId(isExpanded ? null : bk.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <QrCode className="h-4 w-4" strokeWidth={1.5} />
                          {isExpanded ? 'Tutup QR' : 'QR check-in'}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          disabled={cancellingId === bk.id}
                          onClick={() => handleCancel(bk.id)}
                          className="btn btn-danger btn-sm"
                        >
                          {cancellingId === bk.id ? 'Membatalkan' : 'Batalkan'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="flex flex-col items-center gap-6 border-t border-line bg-ground/60 p-6 sm:flex-row">
                      <div className="rounded-2xl border border-line bg-surface p-3">
                        <QRCodeSVG value={bk.booking_code} size={140} level="M" />
                      </div>
                      <div className="text-center sm:text-left">
                        <div className="mono text-[17px] text-ink">{bk.booking_code}</div>
                        <p className="mt-2 max-w-[440px] text-[15px] leading-relaxed text-ink-2">
                          Tunjukkan QR ini ke petugas GOR mulai{' '}
                          <span className="mono text-ink">{reminder.checkInDeadline}</span>. Petugas
                          memulai sesi setelah QR terverifikasi dan menutupnya saat jam main selesai.
                        </p>
                        {bk.status === 'checked_in' && (
                          <p className="mt-3 inline-flex items-center gap-2 text-[15px] text-ok">
                            <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                            Sudah check-in, sesi sedang berjalan
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
