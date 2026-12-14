import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { ARENA_GALLERY_SLIDES, MEDIA, SPORT_MODES } from '../data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  PageRoute,
  SportMode,
  UserAccount,
} from '../types'
import { formatDateISO, getMonthCalendarDays } from '../lib/store'

interface HomePageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  currentUser: UserAccount | null
  onNavigate: (page: PageRoute) => void
  onPickDateForSchedule: (dateISO: string) => void
  onPickModeForBooking: (mode: SportMode) => void
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export const HomePage: React.FC<HomePageProps> = ({
  court,
  bookings,
  currentUser,
  onNavigate,
  onPickDateForSchedule,
  onPickModeForBooking,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const [activeSlide, setActiveSlide] = useState(0)
  const [galleryPaused, setGalleryPaused] = useState(false)
  const dragStartX = useRef<number | null>(null)

  const today = useMemo(() => new Date(), [])
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())

  const todayISO = formatDateISO(today)
  const activeTodayCount = bookings.filter(
    (b) => b.booking_date === todayISO && (b.status === 'active' || b.status === 'checked_in'),
  ).length
  const openSlotsToday =
    court.status === 'active' ? Math.max(0, court.close_hour - court.open_hour - activeTodayCount) : 0

  const calendarCells = useMemo(
    () => getMonthCalendarDays(calYear, calMonth),
    [calYear, calMonth],
  )

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of bookings) {
      if (b.status === 'active' || b.status === 'checked_in') {
        map.set(b.booking_date, (map.get(b.booking_date) ?? 0) + 1)
      }
    }
    return map
  }, [bookings])

  const totalSlides = ARENA_GALLERY_SLIDES.length
  const currentSlideObj = ARENA_GALLERY_SLIDES[activeSlide]

  useEffect(() => {
    if (galleryPaused) return
    const timer = window.setInterval(() => {
      setActiveSlide((i) => (i + 1) % totalSlides)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [galleryPaused, totalSlides])

  const prevSlide = () => setActiveSlide((i) => (i - 1 + totalSlides) % totalSlides)
  const nextSlide = () => setActiveSlide((i) => (i + 1) % totalSlides)

  const getOffset = (idx: number) => {
    let d = idx - activeSlide
    if (d > totalSlides / 2) d -= totalSlides
    if (d < -totalSlides / 2) d += totalSlides
    return d
  }

  const prevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11)
      setCalYear((y) => y - 1)
    } else {
      setCalMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0)
      setCalYear((y) => y + 1)
    } else {
      setCalMonth((m) => m + 1)
    }
  }

  return (
    <div className="w-full">
      {/* ACT 1: Atmospheric Sky Hero + Crisp Architectural Tilted Cards (Ref 1 & 2, refined radii) */}
      <section
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setTilt({
            x: ((e.clientX - r.left) / r.width - 0.5) * 14,
            y: ((e.clientY - r.top) / r.height - 0.5) * 10,
          })
        }}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="relative overflow-hidden bg-[#0E74D8] pt-12 pb-20 text-white sm:pt-16 sm:pb-24"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-50 transition-transform duration-700"
          style={{
            backgroundImage: `url(${MEDIA.skyClouds})`,
            transform: `scale(1.05) translate3d(${-tilt.x * 0.4}px, ${-tilt.y * 0.4}px, 0)`,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10, 86, 184, 0.78) 0%, rgba(28, 134, 232, 0.46) 54%, #F6F8FB 100%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5 text-[#D4FF3F]" />
            <span>{court.name} · 06:00–19:00 WIB</span>
          </div>

          <h1 className="mx-auto mt-5 max-w-4xl text-4xl leading-[1.03] font-extrabold tracking-[-0.03em] text-white drop-shadow-[0_8px_24px_rgba(7,35,84,0.3)] sm:text-6xl lg:text-7xl">
            Satu Lapangan{' '}
            <span className="font-serif-display font-normal italic text-[#D4FF3F]">
              Serbaguna,
            </span>
            <br />
            Empat Mode Olahraga.
          </h1>

          {/* 3 Crisp Tilted Architectural Cards Overlapping Headline Edge */}
          <div className="stage-perspective mx-auto mt-8 grid max-w-4xl grid-cols-1 items-center justify-items-center gap-4 sm:grid-cols-3 sm:gap-0">
            <div
              onClick={() => onNavigate('jadwal')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onNavigate('jadwal')}
              className="w-full max-w-[275px] cursor-pointer rounded-xl border border-white/80 bg-white p-5 text-left text-[#111318] shadow-[0_24px_48px_-14px_rgba(8,36,86,0.32)] transition duration-300 hover:z-30 hover:scale-[1.03] sm:-mr-4"
              style={{
                transform: `rotate(-4deg) translate3d(${tilt.x * 0.35}px, ${tilt.y * 0.35}px, 0)`,
              }}
            >
              <span className="inline-flex items-center gap-1.5 rounded bg-[#EAF7EF] px-2 py-0.5 text-[11px] font-bold text-[#146C3B]">
                <ShieldCheck className="h-3.5 w-3.5" />
                1 Ruang · 0% Bentrok
              </span>
              <p className="mt-3 text-sm leading-snug font-bold text-[#111318]">
                Saat 1 jam dikunci untuk Basket, Futsal, Voli, atau Bulu Tangkis, seluruh lapangan
                otomatis eksklusif milik tim Anda.
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs font-bold text-[#0E74D8]">
                <span>Cek Jadwal Real-Time</span>
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>

            <div
              onClick={() => onNavigate('booking')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onNavigate('booking')}
              className="relative z-20 w-full max-w-[285px] cursor-pointer rounded-xl border border-white/20 bg-[#111318] p-5 text-left text-white shadow-[0_30px_60px_-14px_rgba(7,23,52,0.55)] transition duration-300 hover:scale-[1.03]"
              style={{
                transform: `rotate(1.5deg) translate3d(${tilt.x * 0.65}px, ${tilt.y * 0.6}px, 20px)`,
              }}
            >
              <div className="flex items-center justify-between text-[11px] text-white/60">
                <span className="font-mono-code font-semibold text-[#D4FF3F]">GOR-SERBAGUNA</span>
                <span className="font-mono-code">{todayISO}</span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="tabular-nums text-5xl font-extrabold text-white">
                  {openSlotsToday}
                </span>
                <span className="text-xs font-medium text-white/75">
                  dari {court.close_hour - court.open_hour} slot kosong hari ini
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-dashed border-white/20 pt-3 text-xs">
                <span className="text-white/80">Check-in QR · 15 mnt sebelum main</span>
                <ArrowUpRight className="h-4 w-4 text-[#D4FF3F]" />
              </div>
            </div>

            <div
              onClick={() => onNavigate('booking')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onNavigate('booking')}
              className="w-full max-w-[275px] cursor-pointer overflow-hidden rounded-xl border border-white/80 bg-white p-2.5 text-left text-[#111318] shadow-[0_24px_48px_-14px_rgba(8,36,86,0.32)] transition duration-300 hover:z-30 hover:scale-[1.03] sm:-ml-4"
              style={{
                transform: `rotate(4deg) translate3d(${tilt.x * 0.4}px, ${tilt.y * 0.4}px, 0)`,
              }}
            >
              <div className="relative h-28 w-full overflow-hidden rounded-lg">
                <img
                  src={MEDIA.basketball1}
                  alt="Lapangan Serbaguna GOR"
                  className="h-full w-full object-cover"
                />
                <span className="font-mono-code absolute top-2 left-2 rounded bg-[#111318]/85 px-2 py-0.5 text-[10px] font-bold text-[#D4FF3F]">
                  QR CHECK-IN
                </span>
              </div>
              <div className="px-1.5 pt-2.5 pb-1">
                <p className="text-xs font-extrabold text-[#111318]">Check-In QR 15 Menit</p>
                <p className="mt-0.5 text-[11px] text-[#5B6475]">
                  Tunjukkan QR tiket Anda ke petugas lapangan untuk mulai bermain.
                </p>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
              className="inline-flex items-center gap-2 rounded-md bg-[#111318] px-6 py-3 text-xs font-extrabold text-[#D4FF3F] shadow-md transition hover:bg-[#0B5FB5] hover:text-white"
            >
              <span>{currentUser ? 'Mulai Booking Sekarang' : 'Masuk atau Daftar untuk Booking'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="inline-flex items-center gap-2 rounded-md border border-[#111318]/20 bg-white px-6 py-3 text-xs font-extrabold text-[#111318] transition hover:border-[#111318]"
            >
              <CalendarDays className="h-4 w-4 text-[#0E74D8]" />
              <span>Buka Halaman Jadwal</span>
            </button>
          </div>
        </div>
      </section>

      {/* ACT 2: 3D Panoramic Gallery of the 1 Multipurpose Court & its 4 Convertible Modes */}
      <section className="relative overflow-hidden bg-[#0E1015] py-18 text-white sm:py-24">
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(ellipse 65% 50% at 50% 42%, ${currentSlideObj.accent}22 0%, rgba(14,16,21,0) 70%)`,
          }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono-code text-[11px] font-bold tracking-[0.15em] text-[#D4FF3F] uppercase">
                Fasilitas GOR BINUS @Malang · 1 Lapangan Serbaguna
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                4 Konfigurasi Mode dalam{' '}
                <span className="font-serif-display font-normal italic text-[#D4FF3F]">
                  Satu Ruang
                </span>
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Foto sebelumnya"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-white/8 text-white transition hover:bg-white hover:text-[#111318]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Foto berikutnya"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-white/8 text-white transition hover:bg-white hover:text-[#111318]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 3D Curved Carousel (crisp rounded-xl frames, auto-sliding with pause on hover) */}
          <div
            className="stage-perspective relative mx-auto mt-10 h-[340px] w-full select-none sm:h-[390px]"
            onMouseEnter={() => setGalleryPaused(true)}
            onMouseLeave={() => setGalleryPaused(false)}
            onPointerDown={(e) => {
              setGalleryPaused(true)
              dragStartX.current = e.clientX
            }}
            onPointerUp={(e) => {
              if (dragStartX.current !== null) {
                const delta = e.clientX - dragStartX.current
                if (delta > 45) prevSlide()
                else if (delta < -45) nextSlide()
                dragStartX.current = null
              }
              setGalleryPaused(false)
            }}
          >
            <div className="preserve-3d relative flex h-full w-full items-center justify-center">
              {ARENA_GALLERY_SLIDES.map((slide, idx) => {
                const offset = getOffset(idx)
                const abs = Math.abs(offset)
                if (abs > 2) return null
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      if (offset === 0) onPickModeForBooking(slide.mode)
                      else setActiveSlide(idx)
                    }}
                    className="group absolute h-[300px] w-[240px] cursor-pointer overflow-hidden rounded-xl border text-left transition-all duration-500 sm:h-[350px] sm:w-[310px]"
                    style={{
                      transform: `translateX(${offset * 255}px) translateZ(${-abs * 120}px) rotateY(${offset * -22}deg) scale(${offset === 0 ? 1.03 : 0.86})`,
                      opacity: offset === 0 ? 1 : Math.max(0.32, 1 - abs * 0.32),
                      zIndex: 20 - abs,
                      borderColor:
                        offset === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)',
                    }}
                  >
                    <img
                      src={slide.photo}
                      alt={slide.title}
                      draggable={false}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/25 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <span
                        className="font-mono-code rounded px-2 py-0.5 text-[10px] font-extrabold text-[#111318] uppercase"
                        style={{
                          backgroundColor: offset === 0 ? '#D4FF3F' : 'rgba(255,255,255,0.88)',
                        }}
                      >
                        {slide.tag}
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-4">
                      <h3 className="text-lg font-extrabold text-white">{slide.title}</h3>
                      <p className="mt-1 text-xs text-white/80">{slide.subtitle}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 4 Convertible Sport Mode Strip (Clean Editorial Rows, NOT Bento) */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-white/12 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {SPORT_MODES.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-lg border border-white/12 bg-white/[0.03] p-4 transition hover:border-white/30"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">{m.label}</span>
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: m.accentHex }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/70">{m.equipment}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono-code text-[11px] text-white/60">{m.capacity}</span>
                  <button
                    type="button"
                    onClick={() => onPickModeForBooking(m.id)}
                    className="shrink-0 whitespace-nowrap text-xs font-bold text-[#D4FF3F] hover:underline"
                  >
                    Booking Mode Ini →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT 3: Interactive Calendar Overview + "Cara Booking" Walkthrough */}
      <section className="mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left 7 Cols: Interactive Monthly Calendar on Home Page */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <span className="font-mono-code text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
                  Kalender Ketersediaan Lapangan Serbaguna
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-[#111318]">
                  {MONTH_NAMES[calMonth]} {calYear}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Bulan sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155] hover:border-[#111318]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Bulan berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155] hover:border-[#111318]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#64748B]">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                const bookedCount = bookingsByDate.get(cell.iso) ?? 0
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={cell.isPast}
                    onClick={() => onPickDateForSchedule(cell.iso)}
                    className={`flex flex-col items-center justify-between rounded-md border p-2 text-center transition ${
                      !cell.inCurrentMonth
                        ? 'border-transparent bg-transparent text-[#CBD5E1]'
                        : cell.isPast
                          ? 'cursor-not-allowed border-transparent bg-[#F8FAFC] text-[#94A3B8]'
                          : cell.isToday
                            ? 'border-[#0E74D8] bg-[#EBF5FF] text-[#0B4F96] hover:bg-[#DBEAFE]'
                            : 'border-[#E2E8F0] bg-white text-[#111318] hover:border-[#111318]'
                    }`}
                  >
                    <span className="tabular-nums text-xs font-extrabold">{cell.dayNum}</span>
                    {cell.inCurrentMonth && !cell.isPast && (
                      <span
                        className={`font-mono-code mt-1 rounded px-1 text-[9px] font-bold ${
                          bookedCount > 0
                            ? 'bg-[#111318] text-[#D4FF3F]'
                            : 'bg-[#EAF7EF] text-[#146C3B]'
                        }`}
                      >
                        {bookedCount > 0 ? `${bookedCount} terisi` : 'Kosong'}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <p className="mt-4 text-xs text-[#64748B]">
              Klik tanggal mana pun di kalender untuk langsung melihat detail 13 slot jam{' '}
              <span className="font-mono-code font-semibold text-[#111318]">06:00–19:00 WIB</span>{' '}
              pada halaman <strong>Jadwal</strong>.
            </p>
          </div>

          {/* Right 5 Cols: Cara Booking (How to Book — 4 Crisp Steps) */}
          <div className="flex flex-col justify-between rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <span className="font-mono-code text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
                Panduan Singkat
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#111318]">
                Cara Booking Lapangan
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                Alur reservasi resmi GOR BINUS @Malang dari pendaftaran hingga verifikasi QR di
                lapangan.
              </p>

              <ol className="mt-6 space-y-4">
                {[
                  {
                    step: '01',
                    title: 'Daftar atau Masuk dan Lengkapi Profil',
                    desc: 'Buat akun User Book, lalu isi Nama Lengkap, NIM atau NIP, Jurusan atau Unit, dan No. HP sebelum memesan.',
                    icon: <UserPlus className="h-4 w-4 text-[#0E74D8]" />,
                  },
                  {
                    step: '02',
                    title: 'Pilih Tanggal, Mode, dan Jam Main',
                    desc: 'Pilih mode Basket, Futsal, Voli, atau Bulu Tangkis pada Lapangan Serbaguna pukul 06:00–19:00 WIB dengan durasi 1 jam per slot.',
                    icon: <Clock className="h-4 w-4 text-[#0E74D8]" />,
                  },
                  {
                    step: '03',
                    title: 'Terima QR E-Receipt & Pengingat 15 Menit',
                    desc: 'Sistem menerbitkan QR Code resmi dan mengingatkan Anda 15 menit sebelum jam mulai untuk check-in.',
                    icon: <BellRing className="h-4 w-4 text-[#0E74D8]" />,
                  },
                  {
                    step: '04',
                    title: 'Scan QR ke Petugas GOR & Billing Selesai',
                    desc: 'Tunjukkan QR ke Petugas Lapangan GOR untuk verifikasi kehadiran dan penutupan billing sesi.',
                    icon: <QrCode className="h-4 w-4 text-[#0E74D8]" />,
                  },
                ].map((s) => (
                  <li
                    key={s.step}
                    className="flex items-start gap-3.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-[#E2E8F0]">
                      {s.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-code text-[10px] font-bold text-[#0E74D8]">
                          LANGKAH {s.step}
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-sm font-extrabold text-[#111318]">{s.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#5B6475]">{s.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#111318] py-3 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white"
            >
              <span>{currentUser ? 'Lanjut ke Halaman Booking' : 'Daftar atau Masuk Sekarang'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
