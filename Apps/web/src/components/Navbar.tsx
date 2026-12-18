import React, { useEffect, useState } from 'react'
import { CalendarDays, ClipboardList, Home, LogOut, QrCode, Ticket } from 'lucide-react'
import type { BookingRecord, PageRoute, UserAccount } from '../types'
import { formatSlotRange, getCheckInReminderInfo } from '../lib/store'
import { getSportModeMeta } from '../data/media'
import { Logo } from './Logo'

interface NavbarProps {
  currentPage: PageRoute
  onNavigate: (page: PageRoute) => void
  currentUser: UserAccount | null
  bookings: BookingRecord[]
  onLogout: () => void
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  currentUser,
  bookings,
  onLogout,
}) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const isVerifier = currentUser?.role === 'gor_verifier'

  const nextActiveBooking = currentUser
    ? bookings
        .filter((b) => b.user_id === currentUser.id && b.status === 'active')
        .map((b) => ({ booking: b, info: getCheckInReminderInfo(b, now) }))
        .filter((item) => !item.info.isExpired)
        .sort((a, b) => a.info.startTime.getTime() - b.info.startTime.getTime())[0]
    : undefined

  const navItems: { id: PageRoute; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="h-[18px] w-[18px]" strokeWidth={1.5} />, show: !isVerifier },
    { id: 'jadwal', label: 'Jadwal', icon: <CalendarDays className="h-[18px] w-[18px]" strokeWidth={1.5} />, show: true },
    { id: 'booking', label: 'Pesan', icon: <Ticket className="h-[18px] w-[18px]" strokeWidth={1.5} />, show: !isVerifier },
    { id: 'riwayat', label: 'Riwayat', icon: <ClipboardList className="h-[18px] w-[18px]" strokeWidth={1.5} />, show: !isVerifier },
    { id: 'verifikasi', label: 'Verifikasi QR', icon: <QrCode className="h-[18px] w-[18px]" strokeWidth={1.5} />, show: isVerifier },
  ]
  const visibleItems = navItems.filter((i) => i.show)
  // Desktop shows "Pesan" as the one button on the right, not as a link
  const desktopLinks = visibleItems.filter((i) => i.id !== 'booking')

  return (
    <div className="sticky top-0 z-40 w-full">
      {nextActiveBooking && (
        <div className="bg-ink text-[13px] text-white/85">
          <div className="wrap flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <p className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              {nextActiveBooking.info.isCheckInWindow ? (
                <span>
                  <span className="font-medium text-white">Waktunya check-in.</span> Tunjukkan QR ke
                  petugas GOR untuk {getSportModeMeta(nextActiveBooking.booking.sport_mode).label}{' '}
                  <span className="mono">{formatSlotRange(nextActiveBooking.booking.slot_hour)}</span>
                </span>
              ) : (
                <span>
                  Jadwalmu berikutnya{' '}
                  <span className="mono text-white">
                    {nextActiveBooking.booking.booking_date} ·{' '}
                    {formatSlotRange(nextActiveBooking.booking.slot_hour)}
                  </span>
                  . Check-in mulai{' '}
                  <span className="mono text-white">{nextActiveBooking.info.checkInDeadline}</span>
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="text-[13px] font-medium text-white underline decoration-white/40 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-white"
            >
              Buka tiket
            </button>
          </div>
        </div>
      )}

      <header className="border-b border-line bg-ground/95 backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4 md:grid md:h-[72px] md:grid-cols-[1fr_auto_1fr] md:items-center">
          <div className="justify-self-start">
            <Logo onClick={() => onNavigate(isVerifier ? 'jadwal' : 'home')} />
          </div>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 justify-self-center rounded-full border border-line bg-surface p-1 md:flex"
          >
            {desktopLinks.map((item) => {
              const active = currentPage === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`h-9 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-[background-color,color] duration-150 ${
                    active ? 'bg-sunk text-ink' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center justify-self-end gap-2">
            {currentUser ? (
              <>
                {!isVerifier && (
                  <button
                    type="button"
                    onClick={() => onNavigate('booking')}
                    className="btn btn-accent btn-sm hidden md:inline-flex"
                  >
                    Pesan lapangan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  aria-label={`Profil ${currentUser.full_name}`}
                  className={`relative flex h-9 items-center gap-2 rounded-full border border-line bg-surface pr-1 pl-1 transition-[border-color] duration-150 hover:border-line-strong ${
                    isVerifier ? 'md:pr-3.5' : 'xl:pr-3.5'
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sunk text-[12px] font-medium text-ink">
                    {initials(currentUser.full_name)}
                  </span>
                  <span
                    className={`hidden max-w-[140px] truncate text-sm font-medium text-ink ${
                      isVerifier ? 'md:inline' : 'xl:inline'
                    }`}
                  >
                    {currentUser.full_name}
                  </span>
                  {!currentUser.profile_completed && (
                    <span
                      className="absolute top-0 left-6 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent"
                      aria-label="Profil belum lengkap"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Keluar"
                  title="Keluar"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-ink-2 transition-[background-color,color,border-color] duration-150 hover:border-line hover:bg-sunk hover:text-ink"
                >
                  <LogOut className="h-[17px] w-[17px]" strokeWidth={1.5} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="btn btn-quiet btn-sm"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="btn btn-accent btn-sm hidden md:inline-flex"
                >
                  Pesan lapangan
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Phones: page links sit in the thumb zone */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ground/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1">
          {visibleItems.map((item) => {
            const active = currentPage === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[12px] font-medium transition-[background-color,color] duration-150 ${
                  active ? 'bg-sunk text-ink' : 'text-ink-3'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
