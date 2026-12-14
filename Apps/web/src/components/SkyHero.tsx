import React, { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Database,
  Flame,
  Navigation,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCircle2,
} from 'lucide-react'
import { MEDIA, ROLE_LABELS } from '../data/media'
import type { BookingRecord, SportsFacility, UserAccount } from '../types'
import { formatDateISO, formatSlotRange } from '../lib/store'

interface SkyHeroProps {
  currentUser: UserAccount
  facilities: SportsFacility[]
  bookings: BookingRecord[]
  dataSource: 'supabase' | 'local'
  onOpenAuth: () => void
  onOpenDbModal: () => void
  onJumpToCourt: (facilityId: string) => void
  onJumpToSection: (sectionId: string) => void
}

export const SkyHero: React.FC<SkyHeroProps> = ({
  currentUser,
  facilities,
  bookings,
  dataSource,
  onOpenAuth,
  onOpenDbModal,
  onJumpToCourt,
  onJumpToSection,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [nowClock, setNowClock] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const todayISO = formatDateISO(nowClock)
  const activeToday = bookings.filter((b) => b.booking_date === todayISO && b.status === 'active')
  const totalDailyCapacity = facilities.filter((f) => f.status === 'active').length * 13
  const openSlotsToday = Math.max(0, totalDailyCapacity - activeToday.length)
  const myActiveCount = bookings.filter(
    (b) => b.user_id === currentUser.id && b.status === 'active',
  ).length

  const timeString = `${String(nowClock.getHours()).padStart(2, '0')}:${String(
    nowClock.getMinutes(),
  ).padStart(2, '0')} WIB`

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: nx * 16, y: ny * 12 })
  }

  const handleMouseLeave = () => setTilt({ x: 0, y: 0 })

  const tickerItems = [
    'GOR SERBAGUNA BINUS @MALANG',
    'OPERASIONAL 06:00–19:00 WIB',
    '4 MODE LAPANGAN · BASKET · FUTSAL · VOLI · BULU TANGKIS',
    'ATOMIC ANTI DOUBLE-BOOKING',
    'GRATIS 100% UNTUK CIVITAS BINUS',
    `${openSlotsToday} SLOT TERSEDIA HARI INI`,
  ]

  return (
    <section
      id="hero"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[96vh] w-full overflow-hidden bg-[#0E74D8] text-white"
    >
      {/* Top Editorial Ticker Marquee (Oli Studio inspired) */}
      <div className="relative z-30 border-b border-white/15 bg-[#0A1628]/45 backdrop-blur-md">
        <div className="overflow-hidden py-2">
          <div className="animate-marquee flex items-center gap-8 text-[11px] font-semibold tracking-[0.18em] text-white/85 uppercase">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap">
                <span>{item}</span>
                <span className="h-1 w-1 rounded-full bg-[#D4FF3F]" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Real Sky & Fluffy Clouds Photography Backdrop (Aeline + Capsule inspired) */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55 transition-transform duration-700 ease-out"
        style={{
          backgroundImage: `url(${MEDIA.skyClouds})`,
          transform: `scale(1.06) translate3d(${-tilt.x * 0.45}px, ${-tilt.y * 0.45}px, 0)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8, 92, 198, 0.72) 0%, rgba(28, 134, 232, 0.48) 48%, rgba(145, 200, 248, 0.42) 78%, #F6F8FB 100%)',
        }}
      />

      {/* Floating Glassmorphic Pill Navbar (Capsule & Identity inspired) */}
      <header className="relative z-30 mx-auto flex max-w-7xl items-center justify-between px-4 pt-5 sm:px-8">
        <button
          onClick={() => onJumpToSection('hero')}
          className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/12 px-4 py-2 text-left backdrop-blur-xl transition hover:bg-white/20"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D4FF3F] text-xs font-extrabold text-[#111318]">
            B
          </span>
          <span className="text-sm font-bold tracking-tight text-white">
            BINUS <span className="font-normal text-white/80">GOR</span>
          </span>
        </button>

        {/* Center Floating Pill Nav */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 rounded-full border border-white/25 bg-[#0A1F40]/30 p-1.5 backdrop-blur-xl md:flex"
        >
          {[
            { label: '3D Arena', id: 'arena-3d' },
            { label: 'Jadwal Live', id: 'booking-stage' },
            { label: 'Komunitas & Tiket', id: 'audience-deck' },
            { label: 'Admin & Laporan', id: 'admin-studio' },
          ].map((nav) => (
            <button
              key={nav.id}
              onClick={() => onJumpToSection(nav.id)}
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-white/18 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4FF3F]"
            >
              {nav.label}
            </button>
          ))}
        </nav>

        {/* Right Controls: DB Status + User Switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenDbModal}
            title="Status koneksi Supabase"
            className="hidden items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/20 sm:inline-flex"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                dataSource === 'supabase' ? 'bg-[#4ADE80]' : 'bg-[#D4FF3F]'
              }`}
            />
            <Database className="h-3.5 w-3.5" />
            <span>{dataSource === 'supabase' ? 'Supabase Live' : 'Demo DB'}</span>
          </button>

          <button
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white px-3.5 py-1.5 text-xs font-bold text-[#111318] shadow-lg shadow-sky-950/15 transition hover:scale-[1.02] hover:bg-[#F6F8FB]"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: currentUser.avatar_tint }}
            >
              {currentUser.full_name.charAt(0)}
            </span>
            <span className="max-w-[110px] truncate">{currentUser.full_name.split(' ')[0]}</span>
            <span className="hidden rounded-full bg-[#EEF2F7] px-2 py-0.5 text-[10px] font-semibold text-[#3B4252] sm:inline">
              {ROLE_LABELS[currentUser.role]}
            </span>
          </button>
        </div>
      </header>

      {/* Floating Interactive Audience Cursors (Ref 3 Identity inspired) */}
      <button
        onClick={() => onJumpToCourt('gor-basketball')}
        className="animate-float-a absolute top-[18%] left-[2.5%] z-20 hidden items-center gap-1.5 rounded-full bg-[#111318]/85 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:scale-105 xl:inline-flex"
      >
        <Navigation className="h-3.5 w-3.5 -rotate-90 fill-[#D4FF3F] text-[#D4FF3F]" />
        <span>Christian</span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-[#D4FF3F]">
          Basket 16:00
        </span>
      </button>

      <button
        onClick={() => onJumpToCourt('gor-futsal')}
        className="animate-float-b absolute top-[21%] right-[2.5%] z-20 hidden items-center gap-1.5 rounded-full bg-[#111318]/85 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:scale-105 xl:inline-flex"
      >
        <Navigation className="h-3.5 w-3.5 rotate-180 fill-[#38BDF8] text-[#38BDF8]" />
        <span>Dr. Hendra</span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-[#7DD3FC]">
          Futsal 17:00
        </span>
      </button>

      {/* Main Hero Centerpiece: Giant Typography + Overlapping 3D Tilted Floating Pass Cards */}
      <div className="relative z-20 mx-auto flex max-w-6xl flex-col items-center px-4 pt-10 pb-20 text-center sm:pt-14 sm:pb-24">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-xl">
          <Sparkles className="h-3.5 w-3.5 text-[#D4FF3F]" />
          <span>BINUS @Malang · Gedung Olahraga Serbaguna · {timeString}</span>
        </div>

        {/* Giant Display Headline with Mixed Sans + Italic Instrument Serif */}
        <h1 className="max-w-4xl text-5xl leading-[0.98] font-extrabold tracking-[-0.035em] text-white drop-shadow-[0_10px_30px_rgba(6,44,104,0.28)] sm:text-7xl lg:text-[84px]">
          Satu GOR, Empat{' '}
          <span className="font-serif-display font-normal italic text-[#D4FF3F]">Arena</span>
          <br />
          Reservasi Tanpa Bentrok.
        </h1>

        {/* Floating Tilted Interactive Booking Pass Cards Overlapping Headline (Capsule inspired) */}
        <div className="stage-perspective relative mt-8 w-full max-w-4xl sm:-mt-5">
          <div className="grid grid-cols-1 items-center justify-items-center gap-5 sm:grid-cols-3 sm:gap-0">
            {/* Left Floating Card: Instant Info & Quick Book */}
            <div
              onClick={() => onJumpToSection('booking-stage')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onJumpToSection('booking-stage')}
              className="group w-full max-w-[285px] cursor-pointer rounded-[26px] border border-white/80 bg-white/95 p-5 text-left text-[#111318] shadow-[0_28px_60px_-15px_rgba(9,45,104,0.35)] backdrop-blur-xl transition-all duration-300 hover:z-30 hover:scale-105 sm:-mr-6 sm:-rotate-6"
              style={{
                transform: `rotate(-6deg) translate3d(${tilt.x * 0.4}px, ${tilt.y * 0.4}px, 0)`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7EF] px-2.5 py-1 text-[11px] font-bold text-[#146C3B]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Zero Double-Booking
                </span>
                <CalendarClock className="h-4 w-4 text-[#0E74D8]" />
              </div>
              <p className="mt-3.5 text-[15px] leading-snug font-bold tracking-tight text-[#111318]">
                Pilih lapangan, kunci slot 1 jam, langsung dapat E-Receipt QR.
              </p>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#111318] px-3.5 py-2.5 text-xs font-bold text-white transition group-hover:bg-[#0E74D8]">
                <span>Booking dalam 30 detik</span>
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>

            {/* Center Hero Dark Pass Card (Capsule's iconic obsidian center ticket!) */}
            <div
              onClick={() => onJumpToSection('booking-stage')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onJumpToSection('booking-stage')}
              className="relative z-20 w-full max-w-[295px] cursor-pointer overflow-hidden rounded-[28px] border border-white/20 bg-[#111318] p-5 text-left text-white shadow-[0_36px_80px_-12px_rgba(7,23,52,0.55)] transition-all duration-300 hover:scale-105 sm:rotate-2"
              style={{
                transform: `rotate(2deg) translate3d(${tilt.x * 0.7}px, ${tilt.y * 0.65}px, 24px)`,
              }}
            >
              <div className="flex items-center justify-between text-[11px] text-white/60">
                <span className="font-mono-code font-semibold text-[#D4FF3F]">GOR-MLG · LIVE</span>
                <span className="font-mono-code">06:00–19:00</span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="tabular-nums text-5xl font-extrabold tracking-tight text-white">
                  {openSlotsToday}
                </span>
                <span className="text-sm font-medium text-white/70">slot kosong hari ini</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-white/15 pt-3 text-xs">
                <div className="flex items-center gap-1.5 text-white/80">
                  <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />
                  <span>4 Mode Lapangan Aktif</span>
                </div>
                <span className="font-mono-code rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-[#D4FF3F]">
                  {myActiveCount} Tiketku
                </span>
              </div>
            </div>

            {/* Right Floating Photographic Card: Live Court Preview */}
            <div
              onClick={() => onJumpToSection('arena-3d')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onJumpToSection('arena-3d')}
              className="group relative w-full max-w-[285px] cursor-pointer overflow-hidden rounded-[26px] border border-white/80 bg-white/95 p-3 text-left text-[#111318] shadow-[0_28px_60px_-15px_rgba(9,45,104,0.35)] transition-all duration-300 hover:z-30 hover:scale-105 sm:-ml-6 sm:rotate-6"
              style={{
                transform: `rotate(6deg) translate3d(${tilt.x * 0.45}px, ${tilt.y * 0.45}px, 0)`,
              }}
            >
              <div className="relative h-32 w-full overflow-hidden rounded-[18px]">
                <img
                  src={MEDIA.basketball1}
                  alt="Lapangan Basket Indoor BINUS"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#111318]/80 px-2.5 py-1 text-[10px] font-bold text-[#D4FF3F] backdrop-blur-md">
                  <Flame className="h-3 w-3" />
                  PRIME TIME {formatSlotRange(16)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between px-1.5 pb-1">
                <div>
                  <p className="text-xs font-extrabold text-[#111318]">Galeri 3D Arena</p>
                  <p className="text-[11px] text-[#5B6475]">Basket · Futsal · Voli · Badminton</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111318] text-white transition group-hover:bg-[#0E74D8]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Subcopy + Aeline-style Tactile Lime Pill CTA */}
        <p className="mt-9 max-w-xl text-sm leading-relaxed font-medium text-[#15315B] sm:text-base">
          Cek ketersediaan lapangan secara real-time, kunci jadwal tanpa rebutan manual, dan ajak
          komunitas kampus sparring dalam satu alur interaktif.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onJumpToSection('booking-stage')}
            className="group inline-flex items-center gap-3 rounded-full bg-[#D4FF3F] py-2 pr-2.5 pl-6 text-sm font-extrabold text-[#111318] shadow-[0_14px_30px_-8px_rgba(17,19,24,0.3)] transition hover:scale-[1.03] hover:bg-[#c8f72c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111318]"
          >
            <span>Pesan Lapangan Sekarang</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111318] text-[#D4FF3F] transition group-hover:rotate-45">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </button>

          <button
            onClick={() => onJumpToSection('audience-deck')}
            className="inline-flex items-center gap-2 rounded-full border border-[#111318]/15 bg-white/85 px-6 py-3.5 text-sm font-bold text-[#111318] shadow-sm backdrop-blur-md transition hover:bg-white"
          >
            <Ticket className="h-4 w-4 text-[#0E74D8]" />
            <span>Tiket &amp; Open Sparring ({myActiveCount})</span>
          </button>

          <button
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 rounded-full border border-[#111318]/12 bg-[#111318]/8 px-5 py-3.5 text-sm font-semibold text-[#111318] transition hover:bg-[#111318]/14"
          >
            <UserCircle2 className="h-4 w-4" />
            <span>Ganti Peran (5 Aktor)</span>
          </button>
        </div>
      </div>
    </section>
  )
}
