import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react'
import { ARENA_GALLERY_SLIDES, getSportModeMeta, SPORT_MODES } from '../data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  PageRoute,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from '../types'
import { computeCourtSlots, formatDateISO, getMonthCalendarDays } from '../lib/store'

interface HomePageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount | null
  selectedMode: SportMode
  onSelectMode: (mode: SportMode) => void
  onNavigate: (page: PageRoute) => void
  onPickDateForSchedule: (dateISO: string) => void
  onPickSlotToBook: (dateISO: string, hour: number, mode: SportMode) => void
  onPickModeForBooking: (mode: SportMode) => void
}

const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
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

const MODE_PASTEL: Record<
  SportMode,
  { bg: string; text: string; ring: string; tilt: string }
> = {
  basketball: {
    bg: 'bg-[#FFEDD5]',
    text: 'text-[#C2410C]',
    ring: 'ring-[#FDBA74]',
    tilt: 'sm:-rotate-3',
  },
  futsal: {
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#15803D]',
    ring: 'ring-[#86EFAC]',
    tilt: 'sm:-rotate-1',
  },
  volleyball: {
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#B45309]',
    ring: 'ring-[#FCD34D]',
    tilt: 'sm:rotate-1',
  },
  badminton: {
    bg: 'bg-[#EDE9FE]',
    text: 'text-[#6D28D9]',
    ring: 'ring-[#C4B5FD]',
    tilt: 'sm:rotate-3',
  },
}

export const HomePage: React.FC<HomePageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  selectedMode,
  onSelectMode,
  onNavigate,
  onPickDateForSchedule,
  onPickSlotToBook,
  onPickModeForBooking,
}) => {
  const today = useMemo(() => new Date(), [])
  const todayISO = formatDateISO(today)

  const upcomingDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
      return {
        iso: formatDateISO(d),
        dayName: i === 0 ? 'Hari ini' : DAY_SHORT[d.getDay()],
        dayNum: d.getDate(),
      }
    })
  }, [today])

  const [quickDate, setQuickDate] = useState<string>(todayISO)
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())
  const [galleryIndex, setGalleryIndex] = useState(0)
  const [galleryPaused, setGalleryPaused] = useState(false)
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (galleryPaused) return
    const t = window.setInterval(() => {
      setGalleryIndex((i) => (i + 1) % ARENA_GALLERY_SLIDES.length)
    }, 3600)
    return () => window.clearInterval(t)
  }, [galleryPaused])

  const quickSlots = useMemo(
    () => computeCourtSlots(court, quickDate, bookings, overrides, currentUser?.id ?? null),
    [court, quickDate, bookings, overrides, currentUser?.id],
  )

  const openSlotsCount = quickSlots.filter((s) => s.state === 'available').length
  const totalSlotsCount = court.close_hour - court.open_hour
  const activeModeMeta = getSportModeMeta(selectedMode)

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
    <div className="w-full bg-white">
      {/* ACT 1: Pure White Joyful Pastel Hero + Interactive Fanned Sports Photo Stage */}
      <section
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setMouseTilt({
            x: ((e.clientX - r.left) / r.width - 0.5) * 10,
            y: ((e.clientY - r.top) / r.height - 0.5) * 8,
          })
        }}
        onMouseLeave={() => setMouseTilt({ x: 0, y: 0 })}
        className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16"
      >
        {/* Top Copy + Action Row */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] px-3.5 py-1.5 text-xs font-semibold text-[#C2410C]">
              <MapPin className="h-3.5 w-3.5" />
              <span>GOR BINUS @Malang · 06:00–19:00 WIB · Gratis Sivitas</span>
            </div>

            <h1 className="mt-4 text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-[#292524] sm:text-5xl">
              Main bareng di GOR tanpa rebutan jadwal.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#78716C] sm:text-[15px]">
              Satu lapangan serbaguna untuk Basket, Futsal, Voli, dan Bulu Tangkis. Sentuh foto
              olahraga di bawah untuk memilih mode, lalu langsung kunci jam kosongmu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F97316] px-5 text-xs font-semibold text-white transition duration-150 hover:bg-[#C2410C] active:scale-[0.98]"
            >
              <span>{currentUser ? 'Booking Sekarang' : 'Masuk untuk Booking'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FFF7ED] px-5 text-xs font-semibold text-[#C2410C] transition duration-150 hover:bg-[#FFEDD5] active:scale-[0.98]"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Jadwal Harian</span>
            </button>
          </div>
        </div>

        {/* Interactive Fanned Sports Photo Cards (Swipeable on Mobile, Gently Tilted Fan on Desktop) */}
        <div className="stage-perspective no-scrollbar mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pt-2 pb-4 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
          {SPORT_MODES.map((m, idx) => {
            const active = m.id === selectedMode
            const p = MODE_PASTEL[m.id]
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                style={{
                  transform: active
                    ? `translate3d(${mouseTilt.x * 0.3}px, ${mouseTilt.y * 0.3 - 6}px, 0)`
                    : `translate3d(${mouseTilt.x * (idx % 2 === 0 ? 0.15 : -0.15)}px, 0, 0)`,
                }}
                className={`group relative w-[265px] shrink-0 snap-center overflow-hidden rounded-2xl bg-white p-2 text-left transition duration-300 sm:w-auto ${p.tilt} ${
                  active
                    ? `z-20 ring-2 ${p.ring} shadow-[0_18px_36px_-16px_rgba(15,23,42,0.18)] sm:rotate-0`
                    : 'border border-[#E7E5E4] hover:z-10 hover:-translate-y-1 hover:shadow-[0_14px_28px_-14px_rgba(15,23,42,0.14)]'
                }`}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl">
                  <img
                    src={m.photo}
                    alt={m.label}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#292524]/75 via-transparent to-transparent" />

                  {/* Pastel Mode Pill */}
                  <span
                    className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${p.bg} ${p.text}`}
                  >
                    {m.shortLabel}
                  </span>

                  {active && (
                    <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#292524]">
                      Dipilih ✓
                    </span>
                  )}

                  <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                    <div className="text-base font-extrabold tracking-tight">{m.label}</div>
                    <div className="mt-0.5 text-[11px] text-white/90">{m.capacity}</div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Clean Airy Live Slot Ribbon (Zero Boxy Bento Grid) */}
        <div className="mt-8 border-t border-[#E7E5E4] pt-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${MODE_PASTEL[selectedMode].bg} ${MODE_PASTEL[selectedMode].text}`}
              >
                {activeModeMeta.label}
              </span>
              <span className="text-sm font-bold text-[#292524]">
                {openSlotsCount} dari {totalSlotsCount} slot kosong
              </span>
              <span className="text-xs text-[#78716C]">· Klik jam hijau untuk langsung booking</span>
            </div>

            <button
              type="button"
              onClick={() => onPickDateForSchedule(quickDate)}
              className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#F97316] hover:text-[#C2410C] sm:self-auto"
            >
              <span>Buka Jadwal Lengkap</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 7-Day Pastel Date Strip */}
          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
            {upcomingDays.map((d) => {
              const selected = d.iso === quickDate
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setQuickDate(d.iso)}
                  className={`flex min-w-[74px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition duration-150 active:scale-[0.98] ${
                    selected
                      ? 'bg-[#F97316] text-white'
                      : 'bg-[#FAFAF9] text-[#57534E] hover:bg-[#FFEDD5] hover:text-[#C2410C]'
                  }`}
                >
                  <span>{d.dayName}</span>
                  <span className="font-mono-code font-bold">{d.dayNum}</span>
                </button>
              )
            })}
          </div>

          {/* Horizontal Playful Pastel Slot Pills */}
          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-2">
            {quickSlots.map((slot) => {
              const available = slot.state === 'available'
              return (
                <button
                  key={slot.hour}
                  type="button"
                  disabled={!available}
                  onClick={() => onPickSlotToBook(quickDate, slot.hour, selectedMode)}
                  className={`flex min-w-[112px] shrink-0 flex-col items-start rounded-xl px-3.5 py-2.5 text-left transition duration-150 ${
                    available
                      ? 'bg-[#DCFCE7]/75 text-[#14532D] hover:bg-[#DCFCE7] active:scale-[0.98]'
                      : slot.state === 'my_booking'
                        ? 'cursor-not-allowed bg-[#FFEDD5] text-[#C2410C]'
                        : 'cursor-not-allowed bg-[#FAFAF9] text-[#A8A29E]'
                  }`}
                >
                  <span className="font-mono-code text-xs font-bold">
                    {String(slot.hour).padStart(2, '0')}:00 WIB
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold">
                    {available
                      ? 'Tersedia →'
                      : slot.state === 'my_booking'
                        ? 'Tiketmu'
                        : slot.state === 'maintenance'
                          ? 'Maintenance'
                          : slot.state === 'past'
                            ? 'Lewat'
                            : 'Terisi'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* ACT 2: Interactive Auto-Sliding Arena Photo Filmstrip (Pure White Background) */}
      <section className="border-t border-[#E7E5E4] bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full bg-[#FFEDD5] px-3 py-1 text-[11px] font-bold text-[#C2410C]">
                Galeri Fasilitas GOR
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.03em] text-[#292524] sm:text-3xl">
                Lihat suasana lapangan sebelum main.
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setGalleryIndex(
                    (i) => (i - 1 + ARENA_GALLERY_SLIDES.length) % ARENA_GALLERY_SLIDES.length,
                  )
                }
                aria-label="Foto sebelumnya"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAFAF9] text-[#292524] transition hover:bg-[#FFEDD5] hover:text-[#C2410C] active:scale-[0.96]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setGalleryIndex((i) => (i + 1) % ARENA_GALLERY_SLIDES.length)}
                aria-label="Foto berikutnya"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAFAF9] text-[#292524] transition hover:bg-[#FFEDD5] hover:text-[#C2410C] active:scale-[0.96]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Interactive Photo Showcase */}
          <div
            onMouseEnter={() => setGalleryPaused(true)}
            onMouseLeave={() => setGalleryPaused(false)}
            className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            {/* Main Active Photo */}
            <div className="relative overflow-hidden rounded-2xl lg:col-span-8">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#FAFAF9]">
                <img
                  src={ARENA_GALLERY_SLIDES[galleryIndex].photo}
                  alt={ARENA_GALLERY_SLIDES[galleryIndex].title}
                  className="h-full w-full object-cover transition duration-500"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#292524]/80 via-[#292524]/15 to-transparent" />
              <div className="absolute inset-x-5 bottom-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div className="text-white">
                  <span className="inline-block rounded-full bg-white/90 px-3 py-0.5 text-[10px] font-bold text-[#292524]">
                    {ARENA_GALLERY_SLIDES[galleryIndex].tag}
                  </span>
                  <h3 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
                    {ARENA_GALLERY_SLIDES[galleryIndex].title}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-white/90">
                    {ARENA_GALLERY_SLIDES[galleryIndex].subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPickModeForBooking(ARENA_GALLERY_SLIDES[galleryIndex].mode)}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-[#292524] transition hover:bg-[#FFEDD5] hover:text-[#C2410C] active:scale-[0.98]"
                >
                  <span>Booking Mode Ini</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Interactive Thumbnail Rail (Click any photo to jump) */}
            <div className="grid grid-cols-3 gap-2.5 lg:col-span-4 lg:grid-cols-2">
              {ARENA_GALLERY_SLIDES.map((slide, idx) => {
                const isCur = idx === galleryIndex
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setGalleryIndex(idx)}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-xl transition duration-200 ${
                      isCur
                        ? 'ring-2 ring-[#FB923C] ring-offset-2'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={slide.photo}
                      alt={slide.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#292524]/65 via-transparent to-transparent" />
                    <span className="absolute inset-x-2 bottom-1.5 truncate text-left text-[10px] font-bold text-white">
                      {slide.title}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ACT 3: Airy Pastel Steps + Clean Monthly Calendar on Pure White */}
      <section className="border-t border-[#E7E5E4] bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left 7 Cols: Pure White Monthly Calendar with Pastel Pills */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-bold text-[#15803D]">
                    Kalender Ketersediaan
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#292524]">
                    {MONTH_NAMES[calMonth]} {calYear}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prevMonth}
                    aria-label="Bulan sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAFAF9] text-[#292524] transition hover:bg-[#FFEDD5] hover:text-[#C2410C]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    aria-label="Bulan berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAFAF9] text-[#292524] transition hover:bg-[#FFEDD5] hover:text-[#C2410C]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#78716C]">
                {DAY_SHORT.map((d) => (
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
                      className={`flex min-h-[48px] flex-col items-center justify-between rounded-xl p-1.5 text-center transition duration-150 sm:min-h-[58px] sm:p-2 ${
                        !cell.inCurrentMonth
                          ? 'bg-transparent text-[#D6D3D1]'
                          : cell.isPast
                            ? 'cursor-not-allowed bg-[#FAFAF9] text-[#A8A29E]'
                            : cell.isToday
                              ? 'bg-[#FFEDD5] text-[#C2410C] ring-1 ring-[#FDBA74] hover:bg-[#FED7AA]'
                              : 'bg-white text-[#292524] ring-1 ring-[#E7E5E4] hover:bg-[#FFF7ED] hover:ring-[#FDBA74]'
                      }`}
                    >
                      <span className="font-mono-code text-xs font-bold">{cell.dayNum}</span>
                      {cell.inCurrentMonth && !cell.isPast && (
                        <>
                          <span
                            className={`h-1.5 w-1.5 rounded-full sm:hidden ${
                              bookedCount > 0 ? 'bg-[#FB923C]' : 'bg-[#4ADE80]'
                            }`}
                          />
                          <span
                            className={`font-mono-code hidden rounded-full px-1.5 py-0.5 text-[9px] font-bold sm:inline-block ${
                              bookedCount > 0
                                ? 'bg-[#FFEDD5] text-[#C2410C]'
                                : 'bg-[#DCFCE7] text-[#15803D]'
                            }`}
                          >
                            {bookedCount > 0 ? `${bookedCount} isi` : 'Kosong'}
                          </span>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Right 5 Cols: Airy 4-Step Walkthrough (Pastel Number Circles, Zero Bento Boxes) */}
            <div className="lg:col-span-5">
              <span className="inline-block rounded-full bg-[#EDE9FE] px-3 py-1 text-[11px] font-bold text-[#6D28D9]">
                Cara Booking
              </span>
              <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.03em] text-[#292524]">
                Empat langkah santai sampai lapangan.
              </h2>

              <ol className="mt-7 space-y-6">
                {[
                  {
                    num: '01',
                    bg: 'bg-[#FFEDD5] text-[#C2410C]',
                    title: 'Masuk dan lengkapi profil',
                    desc: 'Daftar akun lalu isi Nama, NIM atau NIP, Jurusan, dan nomor HP aktif.',
                  },
                  {
                    num: '02',
                    bg: 'bg-[#DCFCE7] text-[#15803D]',
                    title: 'Pilih mode dan jam kosong',
                    desc: 'Satu reservasi mengunci seluruh lapangan selama 1 jam pada 06:00–19:00 WIB.',
                  },
                  {
                    num: '03',
                    bg: 'bg-[#FFEDD5] text-[#C2410C]',
                    title: 'Terima QR dan pengingat 15 menit',
                    desc: 'QR tiket langsung terbit dan bisa kamu bagikan ke grup WhatsApp tim.',
                  },
                  {
                    num: '04',
                    bg: 'bg-[#EDE9FE] text-[#6D28D9]',
                    title: 'Scan QR ke petugas GOR',
                    desc: 'Petugas memverifikasi kehadiran di lokasi dan menutup sesi billing selesai.',
                  },
                ].map((step) => (
                  <li key={step.num} className="flex items-start gap-4">
                    <span
                      className={`font-mono-code flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step.bg}`}
                    >
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#292524]">{step.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#78716C]">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
                className="mt-8 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] text-xs font-semibold text-white transition duration-150 hover:bg-[#C2410C] active:scale-[0.98]"
              >
                <span>{currentUser ? 'Lanjut Pilih Jam Main' : 'Daftar atau Masuk Sekarang'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
