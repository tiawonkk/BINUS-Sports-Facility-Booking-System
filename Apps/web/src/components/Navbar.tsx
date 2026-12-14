import React, { useEffect, useState } from 'react'
import {
  BellRing,
  CalendarDays,
  ClipboardList,
  Database,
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
  supabaseConnected: boolean
  onLogout: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  currentUser,
  bookings,
  supabaseConnected,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  // Find next active booking for current booker to power 15-min check-in reminder bar
  const nextActiveBooking = currentUser
    ? bookings
        .filter((b) => b.user_id === currentUser.id && b.status === 'active')
        .map((b) => ({ booking: b, info: getCheckInReminderInfo(b, now) }))
        .filter((item) => !item.info.isExpired)
        .sort((a, b) => a.info.startTime.getTime() - b.info.startTime.getTime())[0]
    : undefined

  const navItems: { id: PageRoute; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'home', label: 'Beranda', icon: <Home className="h-3.5 w-3.5" />, show: true },
    { id: 'jadwal', label: 'Jadwal', icon: <CalendarDays className="h-3.5 w-3.5" />, show: true },
    {
      id: 'booking',
      label: 'Booking',
      icon: <Ticket className="h-3.5 w-3.5" />,
      show: currentUser?.role !== 'gor_verifier',
    },
    {
      id: 'riwayat',
      label: 'Riwayat',
      icon: <ClipboardList className="h-3.5 w-3.5" />,
      show: currentUser?.role !== 'gor_verifier',
    },
    {
      id: 'verifikasi',
      label: 'Verifikasi QR GOR',
      icon: <QrCode className="h-3.5 w-3.5" />,
      show: true,
    },
  ]

  return (
    <div className="sticky top-0 z-40 w-full">
      {/* 15-Minute Check-In Reminder Top Bar (only when user has an upcoming active booking) */}
      {nextActiveBooking && (
        <div
          className={`border-b px-4 py-2 text-xs font-semibold ${
            nextActiveBooking.info.isCheckInWindow
              ? 'border-[#15803D]/30 bg-[#14532D] text-[#DCFCE7]'
              : 'border-[#0E74D8]/20 bg-[#0B1F3A] text-white'
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing
                className={`h-3.5 w-3.5 shrink-0 ${
                  nextActiveBooking.info.isCheckInWindow ? 'text-[#D4FF3F]' : 'text-[#38BDF8]'
                }`}
              />
              {nextActiveBooking.info.isCheckInWindow ? (
                <span>
                  <strong>Waktunya Check-In!</strong> Sesi{' '}
                  <span className="font-mono-code">{nextActiveBooking.booking.booking_code}</span> (
                  {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB) segera dimulai — scan QR
                  ke Petugas GOR sekarang.
                </span>
              ) : (
                <span>
                  Pengingat Check-In: Reservasi{' '}
                  <span className="font-mono-code text-[#D4FF3F]">
                    {nextActiveBooking.booking.booking_code}
                  </span>{' '}
                  ({nextActiveBooking.booking.booking_date} ·{' '}
                  {formatSlotRange(nextActiveBooking.booking.slot_hour)} WIB). Harap hadir 15 menit
                  sebelum mulai ({nextActiveBooking.info.checkInDeadline}).
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('riwayat')}
              className="rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/25"
            >
              Buka QR Tiket →
            </button>
          </div>
        </div>
      )}

      {/* Main Architectural Header */}
      <header className="border-b border-[#E2E8F0] bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111318] text-xs font-extrabold text-[#D4FF3F]">
              B
            </span>
            <div>
              <div className="text-sm leading-none font-extrabold tracking-tight text-[#111318]">
                BINUS @Malang GOR
              </div>
              <div className="mt-0.5 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                Lapangan Serbaguna
              </div>
            </div>
          </button>

          {/* Desktop Multi-Page Navigation */}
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
                    className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#111318] text-white'
                        : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#111318]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                )
              })}
          </nav>

          {/* Right: Supabase Status + Auth/Profile */}
          <div className="hidden items-center gap-2 md:flex">
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#334155]"
              title="Status Database Supabase"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  supabaseConnected ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
              <Database className="h-3 w-3 text-[#64748B]" />
              <span>{supabaseConnected ? 'Supabase Live' : 'Offline'}</span>
            </span>

            {currentUser ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#111318] transition hover:border-[#111318]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#0E74D8]" />
                  <span className="max-w-[120px] truncate">{currentUser.full_name}</span>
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
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] text-[#64748B] transition hover:border-[#DC2626] hover:text-[#DC2626]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0E74D8] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0B5FB5]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk / Daftar</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buka menu"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] text-[#111318] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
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
                    className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-xs font-bold ${
                      currentPage === item.id
                        ? 'bg-[#111318] text-white'
                        : 'text-[#334155] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              <div className="mt-2 border-t border-[#E2E8F0] pt-2">
                {currentUser ? (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('profil')
                        setMobileOpen(false)
                      }}
                      className="text-xs font-bold text-[#111318]"
                    >
                      {currentUser.full_name} ({currentUser.role === 'gor_verifier' ? 'Petugas GOR' : 'User Book'})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLogout()
                        setMobileOpen(false)
                      }}
                      className="rounded-md border border-[#FECACA] px-3 py-1.5 text-xs font-bold text-[#B91C1C]"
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
                    className="w-full rounded-md bg-[#0E74D8] py-2.5 text-xs font-bold text-white"
                  >
                    Masuk / Daftar Akun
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
