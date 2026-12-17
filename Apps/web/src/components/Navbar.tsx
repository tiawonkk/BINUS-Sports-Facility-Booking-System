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
      label: 'Verifikasi QR GOR',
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
              ? 'border-[#BBF7D0] bg-[#14532D] text-white'
              : 'border-[#004488] bg-[#0055A5] text-white'
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="h-3.5 w-3.5 shrink-0 text-white" />
              {nextActiveBooking.info.isCheckInWindow ? (
                <span>
                  <strong>Waktunya Check-In.</strong> Sesi{' '}
                  <span className="font-mono-code font-bold">
                    {nextActiveBooking.booking.booking_code}
                  </span>{' '}
                  pukul {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB segera dimulai —
                  tunjukkan QR ke Petugas GOR.
                </span>
              ) : (
                <span>
                  Pengingat Check-In: Tiket{' '}
                  <span className="font-mono-code font-bold">
                    {nextActiveBooking.booking.booking_code}
                  </span>{' '}
                  pada {nextActiveBooking.booking.booking_date} pukul{' '}
                  {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB. Hadir 15 menit sebelum
                  mulai pukul {nextActiveBooking.info.checkInDeadline}.
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A] transition hover:bg-[#EFF6FF]"
            >
              Buka QR Tiket
            </button>
          </div>
        </div>
      )}

      {/* Swiss Sport Utility Header */}
      <header className="border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0055A5] text-sm font-extrabold tracking-tight text-white">
              B.
            </span>
            <div>
              <div className="text-sm leading-none font-extrabold tracking-[-0.02em] text-[#0F172A]">
                BINUS @Malang GOR
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                Lapangan Serbaguna
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi Utama" className="hidden items-center gap-1 md:flex">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const active = currentPage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition duration-150 ${
                      active
                        ? 'bg-[#EFF6FF] font-bold text-[#0055A5]'
                        : 'text-[#475569] hover:bg-[#F3F5F8] hover:text-[#0F172A]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                )
              })}
          </nav>

          {/* Right Auth Controls */}
          <div className="hidden items-center gap-2 md:flex">
            {currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] transition hover:border-[#94A3B8]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#0055A5]" />
                  <span className="max-w-[130px] truncate">{currentUser.full_name}</span>
                  {!currentUser.profile_completed && (
                    <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                      Lengkapi
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Keluar"
                  aria-label="Keluar"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] text-[#64748B] transition hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0055A5] px-4 text-xs font-bold text-white transition duration-150 hover:bg-[#004488]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk atau Daftar</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Button (>= 40px touch target) */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buka menu navigasi"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] text-[#0F172A] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 md:hidden">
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
                    className={`flex h-11 items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold ${
                      currentPage === item.id
                        ? 'bg-[#EFF6FF] font-bold text-[#0055A5]'
                        : 'text-[#334155] hover:bg-[#F3F5F8]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              <div className="mt-2 border-t border-[#E2E8F0] pt-3">
                {currentUser ? (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('profil')
                        setMobileOpen(false)
                      }}
                      className="text-xs font-bold text-[#0F172A]"
                    >
                      {currentUser.full_name} ·{' '}
                      {currentUser.role === 'gor_verifier' ? 'Petugas GOR' : 'User Book'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLogout()
                        setMobileOpen(false)
                      }}
                      className="rounded-md border border-[#FECACA] px-3 py-2 text-xs font-bold text-[#B91C1C]"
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
                    className="h-11 w-full rounded-md bg-[#0055A5] text-xs font-bold text-white"
                  >
                    Masuk atau Daftar Akun
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </div>
  )
}
