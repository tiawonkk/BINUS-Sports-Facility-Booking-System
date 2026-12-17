import React, { useEffect, useState } from 'react'
import {
  BellRing,
  CalendarDays,
  ClipboardList,
  Home,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react'
import type { BookingRecord, PageRoute, UserAccount } from '../types'
import { formatSlotRange, getCheckInReminderInfo } from '../lib/store'

interface NavbarProps {
  currentPage: PageRoute
  onNavigate: (page: PageRoute) => void
  currentUser: UserAccount | null
  bookings: BookingRecord[]
  onLogout: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  currentUser,
  bookings,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const nextActiveBooking = currentUser
    ? bookings
        .filter((b) => b.user_id === currentUser.id && b.status === 'active')
        .map((b) => ({ booking: b, info: getCheckInReminderInfo(b, now) }))
        .filter((item) => !item.info.isExpired)
        .sort((a, b) => a.info.startTime.getTime() - b.info.startTime.getTime())[0]
    : undefined

  const navItems: { id: PageRoute; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="h-4 w-4" />, show: true },
    { id: 'jadwal', label: 'Jadwal', icon: <CalendarDays className="h-4 w-4" />, show: true },
    {
      id: 'booking',
      label: 'Booking',
      icon: <Ticket className="h-4 w-4" />,
      show: currentUser?.role !== 'gor_verifier',
    },
    {
      id: 'riwayat',
      label: 'Riwayat',
      icon: <ClipboardList className="h-4 w-4" />,
      show: currentUser?.role !== 'gor_verifier',
    },
    {
      id: 'verifikasi',
      label: 'Verifikasi QR',
      icon: <QrCode className="h-4 w-4" />,
      show: currentUser?.role === 'gor_verifier',
    },
  ]

  return (
    <div className="sticky top-0 z-40 w-full">
      {/* 15-Minute Check-In Reminder Top Bar */}
      {nextActiveBooking && (
        <div
          className={`border-b px-4 py-2 text-xs font-medium ${
            nextActiveBooking.info.isCheckInWindow
              ? 'border-[#0057FF] bg-[#0057FF] text-white'
              : 'border-[#27272A] bg-[#111111] text-[#F9F9F8]'
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="h-3.5 w-3.5 shrink-0" />
              {nextActiveBooking.info.isCheckInWindow ? (
                <span>
                  <strong>Waktunya Check-In.</strong> Sesi{' '}
                  <span className="font-mono-code font-semibold">
                    {nextActiveBooking.booking.booking_code}
                  </span>{' '}
                  pukul {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB segera mulai —
                  tunjukkan QR ke Petugas GOR.
                </span>
              ) : (
                <span>
                  Pengingat 15 menit sebelum main:{' '}
                  <span className="font-mono-code font-semibold">
                    {nextActiveBooking.booking.booking_code}
                  </span>{' '}
                  pada {nextActiveBooking.booking.booking_date} pukul{' '}
                  {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB. Check-in dibuka pukul{' '}
                  <span className="font-mono-code font-semibold">
                    {nextActiveBooking.info.checkInDeadline}
                  </span>
                  .
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition duration-150 hover:bg-white/25 active:scale-[0.98]"
            >
              Buka QR Tiket →
            </button>
          </div>
        </div>
      )}

      {/* Subtle macOS-style Glass Sticky Header */}
      <header className="border-b border-[#E6E5E0] bg-[#F9F9F8]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left transition duration-150 active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111111] text-sm font-extrabold tracking-tight text-white">
              B<span className="text-[#0057FF]">.</span>
            </span>
            <div>
              <div className="text-sm leading-none font-bold tracking-tight text-[#111111]">
                BINUS @Malang GOR
              </div>
              <div className="font-mono-code mt-1 text-[10px] font-medium tracking-wider text-[#85847C] uppercase">
                Lapangan Serbaguna
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi Halaman" className="hidden items-center gap-1 md:flex">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const active = currentPage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition duration-150 active:scale-[0.98] ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#57564F] hover:bg-[#F2F1EC] hover:text-[#111111]'
                    }`}
                  >
                    {item.id === 'verifikasi' && <QrCode className="h-3.5 w-3.5" />}
                    <span>{item.label}</span>
                  </button>
                )
              })}
          </nav>

          {/* Right Auth / Profile */}
          <div className="hidden items-center gap-2 md:flex">
            {currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E6E5E0] bg-white px-3 text-xs font-semibold text-[#111111] transition duration-150 hover:border-[#111111] active:scale-[0.98]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#0057FF]" />
                  <span className="max-w-[130px] truncate">{currentUser.full_name}</span>
                  {!currentUser.profile_completed && (
                    <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      Lengkapi
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar"
                  aria-label="Keluar"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E5E0] bg-white text-[#57564F] transition duration-150 hover:border-[#DC2626] hover:text-[#DC2626] active:scale-[0.98]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0057FF] px-4 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buka menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-white text-[#111111] transition duration-150 active:scale-[0.98] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#E6E5E0] bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems
                .filter((i) => i.show)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id)
                      setMobileOpen(false)
                    }}
                    className={`flex h-11 items-center gap-2 rounded-lg px-3.5 text-left text-xs font-semibold transition duration-150 ${
                      currentPage === item.id
                        ? 'bg-[#111111] text-white'
                        : 'text-[#57564F] hover:bg-[#F2F1EC]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              <div className="mt-2 border-t border-[#E6E5E0] pt-2.5">
                {currentUser ? (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('profil')
                        setMobileOpen(false)
                      }}
                      className="text-xs font-semibold text-[#111111]"
                    >
                      {currentUser.full_name} ·{' '}
                      {currentUser.role === 'gor_verifier' ? 'Petugas GOR' : 'Mahasiswa'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLogout()
                        setMobileOpen(false)
                      }}
                      className="rounded-lg border border-[#FECACA] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                    >
                      Keluar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('auth')
                      setMobileOpen(false)
                    }}
                    className="h-11 w-full rounded-lg bg-[#0057FF] text-xs font-semibold text-white"
                  >
                    Masuk atau Daftar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation (Fitts's Law, md:hidden) */}
      <nav
        aria-label="Navigasi Mobile"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E6E5E0] bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const active = currentPage === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[10px] font-semibold transition duration-150 active:scale-[0.96] ${
                    active ? 'bg-[#EEF4FF] text-[#0057FF]' : 'text-[#57564F]'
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
