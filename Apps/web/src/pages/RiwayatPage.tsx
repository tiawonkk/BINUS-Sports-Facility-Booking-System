import React, { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  QrCode,
  Trash2,
} from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type { BookingRecord, PageRoute, UserAccount } from '../types'
import {
  cancelReservation,
  formatSlotRange,
  getCheckInReminderInfo,
} from '../lib/store'

interface RiwayatPageProps {
  bookings: BookingRecord[]
  currentUser: UserAccount | null
  onBookingCancelled: (bookingId: string) => void
  onNavigate: (page: PageRoute) => void
}

export const RiwayatPage: React.FC<RiwayatPageProps> = ({
  bookings,
  currentUser,
  onBookingCancelled,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'checked_in' | 'completed' | 'cancelled'>('all')
  const [expandedQrId, setExpandedQrId] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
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
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#EBF5FF] text-[#0E74D8]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#111318]">
            Masuk untuk Melihat Riwayat &amp; QR Tiket
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5B6475]">
            Riwayat pemesanan, QR Check-In, dan pengingat 15 menit sebelum mulai hanya tampil untuk
            akun yang sudah login.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="mt-6 rounded-md bg-[#0E74D8] px-6 py-2.5 text-xs font-extrabold text-white"
          >
            Masuk / Daftar Sekarang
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
      new Notification('Pengingat Check-In GOR BINUS @Malang', {
        body: `Tiket ${nextUpcoming.booking.booking_code} (${formatSlotRange(nextUpcoming.booking.slot_hour)} WIB). Harap tiba 15 menit sebelum mulai (${nextUpcoming.info.checkInDeadline}).`,
      })
    }
  }

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId)
    const res = await cancelReservation(bookingId)
    setCancellingId(null)
    if (res.ok) onBookingCancelled(bookingId)
  }

  const statusBadge = (status: BookingRecord['status']) => {
    switch (status) {
      case 'active':
        return 'bg-[#EBF5FF] text-[#0B4F96]'
      case 'checked_in':
        return 'bg-[#FEF3C7] text-[#B45309]'
      case 'completed':
        return 'bg-[#EAF7EF] text-[#146C3B]'
      case 'cancelled':
        return 'bg-[#FEF2F2] text-[#B91C1C]'
      default:
        return 'bg-[#F1F5F9] text-[#64748B]'
    }
  }

  const statusLabel = (status: BookingRecord['status']) => {
    switch (status) {
      case 'active':
        return 'Menunggu Check-In'
      case 'checked_in':
        return 'Sedang Bermain (Verified)'
      case 'completed':
        return 'Selesai (Billing Selesai)'
      case 'cancelled':
        return 'Dibatalkan'
      default:
        return status
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono-code inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
            <ClipboardList className="h-3.5 w-3.5" />
            Riwayat &amp; Tiket QR
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111318] sm:text-3xl">
            Reservasi Saya
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'active', 'checked_in', 'completed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                filter === tab
                  ? 'bg-[#111318] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#111318]'
              }`}
            >
              {tab === 'all'
                ? 'Semua'
                : tab === 'active'
                  ? 'Aktif'
                  : tab === 'checked_in'
                    ? 'Check-In'
                    : tab === 'completed'
                      ? 'Selesai'
                      : 'Batal'}
            </button>
          ))}
        </div>
      </div>

      {/* 15-Minute Check-In Reminder Card */}
      {nextUpcoming && (
        <div
          className={`mt-6 flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-center ${
            nextUpcoming.info.isCheckInWindow
              ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D]'
              : 'border-[#0E74D8]/30 bg-[#EBF5FF] text-[#0B3B73]'
          }`}
        >
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <h2 className="text-sm font-extrabold">
                {nextUpcoming.info.isCheckInWindow
                  ? 'Waktunya Check-In Sekarang! (≤ 15 Menit Sebelum Mulai)'
                  : 'Pengingat Check-In 15 Menit Sebelum Mulai'}
              </h2>
              <p className="mt-1 text-xs">
                Tiket <strong className="font-mono-code">{nextUpcoming.booking.booking_code}</strong>{' '}
                ({getSportModeMeta(nextUpcoming.booking.sport_mode).label} ·{' '}
                {nextUpcoming.booking.booking_date} pukul{' '}
                {formatSlotRange(nextUpcoming.booking.slot_hour)} WIB). Harap scan QR ke Petugas
                Lapangan GOR maksimal pukul{' '}
                <strong className="font-mono-code">{nextUpcoming.info.checkInDeadline}</strong>.
              </p>
              {nextUpcoming.info.minutesUntilStart > 0 && (
                <p className="font-mono-code mt-1 text-[11px] font-bold">
                  Hitung mundur: {Math.floor(nextUpcoming.info.minutesUntilStart / 60)} jam{' '}
                  {nextUpcoming.info.minutesUntilStart % 60} menit menuju jam main.
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
              <button
                type="button"
                onClick={enableBrowserReminder}
                className="inline-flex items-center gap-1.5 rounded-md border border-current/25 bg-white px-3 py-2 text-xs font-bold"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Aktifkan Notifikasi</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpandedQrId(nextUpcoming.booking.id)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#111318] px-3.5 py-2 text-xs font-extrabold text-[#D4FF3F]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Tampilkan QR</span>
            </button>
          </div>
        </div>
      )}

      {/* Bookings List */}
      <div className="mt-6 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
            <ClipboardList className="mx-auto h-8 w-8 text-[#94A3B8]" />
            <h3 className="mt-3 text-sm font-extrabold text-[#111318]">
              Belum ada data reservasi
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              Anda belum memiliki reservasi pada filter ini. Mulai pesan Lapangan Serbaguna sekarang.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="mt-4 rounded-md bg-[#111318] px-5 py-2 text-xs font-extrabold text-[#D4FF3F]"
            >
              Buat Reservasi Baru
            </button>
          </div>
        ) : (
          filtered.map((bk) => {
            const modeMeta = getSportModeMeta(bk.sport_mode)
            const reminder = getCheckInReminderInfo(bk, now)
            const isExpanded = expandedQrId === bk.id
            const canCancel = bk.status === 'active' && reminder.minutesUntilStart > 0

            return (
              <div
                key={bk.id}
                className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <img
                      src={modeMeta.photo}
                      alt={modeMeta.label}
                      className="h-16 w-16 rounded-md object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-xs font-extrabold text-[#111318]">
                          {bk.booking_code}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${statusBadge(bk.status)}`}
                        >
                          {statusLabel(bk.status)}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-extrabold text-[#111318]">
                        Lapangan Serbaguna · {modeMeta.label}
                      </h3>
                      <div className="font-mono-code mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {bk.booking_date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {formatSlotRange(bk.slot_hour)} WIB
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(bk.status === 'active' || bk.status === 'checked_in') && (
                      <button
                        type="button"
                        onClick={() => setExpandedQrId(isExpanded ? null : bk.id)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#111318] px-3.5 py-2 text-xs font-bold text-[#D4FF3F]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>{isExpanded ? 'Tutup QR' : 'QR Check-In'}</span>
                      </button>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === bk.id}
                        onClick={() => handleCancel(bk.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#B91C1C] transition hover:bg-[#FEE2E2] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{cancellingId === bk.id ? 'Membatalkan...' : 'Batalkan'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Real QR Pass */}
                {isExpanded && (
                  <div className="flex flex-col items-center gap-5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:flex-row">
                    <div className="rounded-md border border-[#E2E8F0] bg-white p-3">
                      <QRCodeSVG value={bk.booking_code} size={136} level="M" />
                    </div>
                    <div className="text-center sm:text-left">
                      <div className="font-mono-code text-sm font-extrabold text-[#111318]">
                        {bk.booking_code}
                      </div>
                      <p className="mt-1 max-w-md text-xs text-[#5B6475]">
                        Tunjukkan QR Code ini kepada <strong>Petugas Lapangan GOR</strong> minimal{' '}
                        <strong>15 menit sebelum mulai ({reminder.checkInDeadline})</strong>. Setelah
                        terverifikasi, jam billing sesi Anda akan dimulai dan diselesaikan oleh
                        petugas di lokasi.
                      </p>
                      {bk.status === 'checked_in' && (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#EAF7EF] px-2.5 py-1 text-xs font-bold text-[#146C3B]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Sudah Check-In — Sesi Sedang Berlangsung</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
