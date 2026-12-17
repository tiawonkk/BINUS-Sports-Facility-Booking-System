import React, { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
} from 'lucide-react'
import { getSportModeMeta, SPORT_MODES } from '../data/media'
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

  // 7-day rolling strip (Hick's Law — concise immediate choices)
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

  const quickSlots = useMemo(
    () => computeCourtSlots(court, quickDate, bookings, overrides, currentUser?.id ?? null),
    [court, quickDate, bookings, overrides, currentUser?.id],
  )

  const openSlotsCount = quickSlots.filter((s) => s.state === 'available').length
  const totalSlotsCount = court.close_hour - court.open_hour
  const activeModeMeta = getSportModeMeta(selectedMode)

  // Gestalt + Miller's Law: chunk 13 hourly slots into 3 readable periods
  const slotGroups = useMemo(
    () => [
      { label: 'Pagi', range: '06:00–11:00', items: quickSlots.filter((s) => s.hour < 11) },
      {
        label: 'Siang',
        range: '11:00–15:00',
        items: quickSlots.filter((s) => s.hour >= 11 && s.hour < 15),
      },
      { label: 'Sore', range: '15:00–19:00', items: quickSlots.filter((s) => s.hour >= 15) },
    ],
    [quickSlots],
  )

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
    <div className="w-full">
      {/* SECTION 1: Asymmetric 7:5 Swiss Editorial Hero + Live Interactive Slot Matrix */}
      <section className="border-b border-[#E6E5E0] bg-[#F9F9F8]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:pt-14 lg:pb-16">
          {/* Left 7 Cols: Clear Thesis, Mode Selector, Direct Action */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6E5E0] bg-white px-3 py-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  court.status === 'active' ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
              <span className="font-mono-code text-[11px] font-medium text-[#57564F]">
                GOR BINUS @MALANG · 06:00–19:00 WIB
              </span>
            </div>

            <h1 className="mt-5 max-w-xl text-4xl leading-[1.06] font-extrabold tracking-[-0.035em] text-[#111111] sm:text-5xl">
              Pesan lapangan serbaguna kampus tanpa bentrok.
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#57564F] sm:text-[15px]">
              Satu arena untuk Basket, Futsal, Voli, dan Bulu Tangkis. Pilih jam kosong di sebelah,
              kunci slot 1 jam untuk timmu, lalu tunjukkan QR ke petugas GOR.
            </p>

            {/* 4 Mode Selector Pills */}
            <div className="mt-7">
              <div className="font-mono-code text-[11px] font-medium text-[#85847C] uppercase">
                Pilih Mode Permainan
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SPORT_MODES.map((m) => {
                  const active = m.id === selectedMode
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMode(m.id)}
                      className={`h-10 rounded-lg border px-4 text-xs font-semibold transition duration-150 active:scale-[0.98] ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E5E0] bg-white text-[#57564F] hover:border-[#111111] hover:text-[#111111]'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Primary CTA Pair */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0057FF] px-5 text-xs font-semibold text-white transition duration-150 hover:bg-[#0043C7] active:scale-[0.98]"
              >
                <span>{currentUser ? 'Booking Lapangan Sekarang' : 'Masuk untuk Booking'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jadwal')}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#E6E5E0] bg-white px-5 text-xs font-semibold text-[#111111] transition duration-150 hover:border-[#111111] active:scale-[0.98]"
              >
                <CalendarDays className="h-4 w-4 text-[#57564F]" />
                <span>Lihat Jadwal Harian</span>
              </button>
            </div>

            {/* Compact Real Operational Facts (Hairline strip, zero fake numbers) */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-[#E6E5E0] pt-5 sm:mt-10 sm:gap-4 sm:pt-6">
              <div>
                <div className="font-mono-code text-lg font-bold tracking-tight text-[#111111] sm:text-2xl">
                  {openSlotsCount}
                  <span className="text-xs font-medium text-[#85847C] sm:text-sm"> dari {totalSlotsCount}</span>
                </div>
                <div className="mt-1 text-[11px] leading-snug text-[#57564F] sm:text-xs">
                  Slot kosong dipilih
                </div>
              </div>
              <div>
                <div className="font-mono-code text-lg font-bold tracking-tight text-[#111111] sm:text-2xl">
                  Rp 0
                </div>
                <div className="mt-1 text-[11px] leading-snug text-[#57564F] sm:text-xs">
                  Gratis sivitas BINUS
                </div>
              </div>
              <div>
                <div className="font-mono-code text-lg font-bold tracking-tight text-[#111111] sm:text-2xl">
                  15 mnt
                </div>
                <div className="mt-1 text-[11px] leading-snug text-[#57564F] sm:text-xs">
                  Batas check-in QR
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Interactive Availability Matrix (Show, don't just tell) */}
          <div className="rounded-xl border border-[#E6E5E0] bg-white p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#E6E5E0] pb-3.5">
              <div>
                <div className="font-mono-code text-[11px] font-semibold text-[#0057FF] uppercase">
                  Jadwal Live · {activeModeMeta.shortLabel}
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#111111]">
                  Klik jam kosong untuk langsung booking
                </div>
              </div>
              <button
                type="button"
                onClick={() => onPickDateForSchedule(quickDate)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#57564F] transition hover:text-[#111111]"
              >
                <span>Detail</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 7-Day Horizontal Date Strip */}
            <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {upcomingDays.map((d) => {
                const selected = d.iso === quickDate
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setQuickDate(d.iso)}
                    className={`flex min-w-[60px] flex-1 flex-col items-center rounded-lg border py-2 transition duration-150 active:scale-[0.98] ${
                      selected
                        ? 'border-[#0057FF] bg-[#0057FF] text-white'
                        : 'border-[#E6E5E0] bg-[#F9F9F8] text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-medium ${
                        selected ? 'text-white/85' : 'text-[#85847C]'
                      }`}
                    >
                      {d.dayName}
                    </span>
                    <span className="font-mono-code mt-0.5 text-sm font-bold">{d.dayNum}</span>
                  </button>
                )
              })}
            </div>

            {/* Chunked Slot Matrix: Pagi, Siang, Sore */}
            <div className="mt-4 space-y-4">
              {slotGroups.map((group) => (
                <div key={group.label}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#57564F]">{group.label}</span>
                    <span className="font-mono-code text-[10px] text-[#85847C]">
                      {group.range} WIB
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {group.items.map((slot) => {
                      const available = slot.state === 'available'
                      return (
                        <button
                          key={slot.hour}
                          type="button"
                          disabled={!available}
                          onClick={() => onPickSlotToBook(quickDate, slot.hour, selectedMode)}
                          className={`flex h-11 flex-col items-start justify-center rounded-lg border px-2.5 text-left transition duration-150 ${
                            available
                              ? 'border-[#E6E5E0] bg-white text-[#111111] hover:border-[#0057FF] hover:bg-[#EEF4FF] active:scale-[0.98]'
                              : slot.state === 'my_booking'
                                ? 'cursor-not-allowed border-[#0057FF]/30 bg-[#EEF4FF] text-[#0057FF]'
                                : 'cursor-not-allowed border-transparent bg-[#F2F1EC] text-[#85847C]'
                          }`}
                        >
                          <span className="font-mono-code text-xs font-semibold leading-none">
                            {String(slot.hour).padStart(2, '0')}:00
                          </span>
                          <span
                            className={`mt-1 text-[10px] font-medium leading-none ${
                              available
                                ? 'text-[#15803D]'
                                : slot.state === 'my_booking'
                                  ? 'text-[#0057FF]'
                                  : 'text-[#85847C]'
                            }`}
                          >
                            {available
                              ? 'Kosong'
                              : slot.state === 'my_booking'
                                ? 'Tiketmu'
                                : slot.state === 'maintenance'
                                  ? 'Tutup'
                                  : slot.state === 'past'
                                    ? 'Lewat'
                                    : 'Terisi'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Asymmetric 8:4 Editorial Facility Preview (Zero 3D Carousel, Zero Slop) */}
      <section className="border-b border-[#E6E5E0] bg-white py-14 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-code text-[11px] font-medium text-[#85847C] uppercase">
                Fasilitas Arena
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-3xl">
                Satu lapangan, empat setelan perlengkapan.
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#57564F]">
              <MapPin className="h-3.5 w-3.5 text-[#0057FF]" />
              <span>Gedung Olahraga Kampus BINUS @Malang</span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 8 Cols: Crisp Editorial Photograph */}
            <div className="overflow-hidden rounded-xl border border-[#E6E5E0] bg-[#F9F9F8] lg:col-span-8">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#111111]">
                <img
                  src={activeModeMeta.photo}
                  alt={activeModeMeta.label}
                  className="h-full w-full object-cover transition duration-300"
                />
              </div>
              <div className="flex flex-col justify-between gap-3 border-t border-[#E6E5E0] bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code rounded bg-[#F2F1EC] px-2 py-0.5 text-[10px] font-semibold text-[#111111] uppercase">
                      {activeModeMeta.capacity}
                    </span>
                    <span className="text-sm font-bold text-[#111111]">{activeModeMeta.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#57564F]">{activeModeMeta.equipment}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onPickModeForBooking(activeModeMeta.id)}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#111111] px-4 text-xs font-semibold text-white transition duration-150 hover:bg-[#0057FF] active:scale-[0.98]"
                >
                  <span>Booking {activeModeMeta.shortLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right 4 Cols: Hairline Mode Spec Switcher */}
            <div className="flex flex-col divide-y divide-[#E6E5E0] overflow-hidden rounded-xl border border-[#E6E5E0] bg-white lg:col-span-4">
              {SPORT_MODES.map((m, idx) => {
                const active = m.id === selectedMode
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`flex flex-1 flex-col justify-center p-5 text-left transition duration-150 ${
                      active ? 'bg-[#F9F9F8]' : 'bg-white hover:bg-[#F9F9F8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code text-[11px] font-semibold text-[#85847C]">
                        0{idx + 1}
                      </span>
                      {active && (
                        <span className="font-mono-code text-[10px] font-semibold text-[#0057FF] uppercase">
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[#111111]">{m.label}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#57564F]">{m.equipment}</p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Cara Booking (Clean 4-Column Hairline Strip, Zero Card-in-Card) */}
      <section className="border-b border-[#E6E5E0] bg-[#F9F9F8] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="font-mono-code text-[11px] font-medium text-[#85847C] uppercase">
            Cara Booking
          </div>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
            Empat langkah dari akun hingga scan QR.
          </h2>

          <ol className="mt-8 grid grid-cols-1 divide-y divide-[#E6E5E0] rounded-xl border border-[#E6E5E0] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {[
              {
                num: '01',
                title: 'Masuk dan lengkapi profil',
                desc: 'Daftar akun lalu isi Nama, NIM atau NIP, Jurusan, dan nomor HP aktif.',
              },
              {
                num: '02',
                title: 'Pilih mode dan jam kosong',
                desc: 'Satu reservasi mengunci seluruh lapangan selama 1 jam pada 06:00–19:00 WIB.',
              },
              {
                num: '03',
                title: 'Terima QR dan pengingat',
                desc: 'QR tiket langsung terbit. Sistem mengingatkan 15 menit sebelum jadwal main.',
              },
              {
                num: '04',
                title: 'Scan QR ke petugas GOR',
                desc: 'Petugas lapangan memverifikasi kehadiran dan menutup sesi billing selesai.',
              },
            ].map((step) => (
              <li key={step.num} className="p-5">
                <div className="font-mono-code text-xs font-bold text-[#0057FF]">{step.num}</div>
                <h3 className="mt-3 text-sm font-bold text-[#111111]">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57564F]">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECTION 4: Monthly Calendar Overview (Swiss Timetable Grid) */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <div className="font-mono-code text-[11px] font-medium text-[#85847C] uppercase">
                Kalender Bulanan
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-[#111111]">
                Rencanakan jadwal latihan timmu lebih awal.
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[#57564F]">
                Klik tanggal mana pun pada kalender untuk melihat rincian 13 slot jam pada halaman
                Jadwal.
              </p>

              <div className="mt-6 space-y-2 border-t border-[#E6E5E0] pt-5 text-xs text-[#57564F]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#0057FF]" />
                  <span>Hari ini</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#111111]" />
                  <span>Ada sesi terpesan</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#E6E5E0] bg-white" />
                  <span>Seluruh 13 slot kosong</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E5E0] bg-[#F9F9F8] p-5 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[#E6E5E0] pb-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#0057FF]" />
                  <h3 className="text-base font-bold text-[#111111]">
                    {MONTH_NAMES[calMonth]} {calYear}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prevMonth}
                    aria-label="Bulan sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E5E0] bg-white text-[#111111] transition duration-150 hover:border-[#111111] active:scale-[0.98]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    aria-label="Bulan berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E5E0] bg-white text-[#111111] transition duration-150 hover:border-[#111111] active:scale-[0.98]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#85847C]">
                {DAY_SHORT.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-1.5">
                {calendarCells.map((cell) => {
                  const bookedCount = bookingsByDate.get(cell.iso) ?? 0
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={cell.isPast}
                      onClick={() => onPickDateForSchedule(cell.iso)}
                      className={`flex min-h-[46px] flex-col items-center justify-between rounded-lg border p-1.5 text-center transition duration-150 sm:min-h-[54px] sm:p-2 ${
                        !cell.inCurrentMonth
                          ? 'border-transparent bg-transparent text-[#D0CEC7]'
                          : cell.isPast
                            ? 'cursor-not-allowed border-transparent bg-[#F2F1EC]/70 text-[#85847C]'
                            : cell.isToday
                              ? 'border-[#0057FF] bg-[#EEF4FF] text-[#0057FF] hover:bg-[#DBEAFE] active:scale-[0.98]'
                              : 'border-[#E6E5E0] bg-white text-[#111111] hover:border-[#111111] active:scale-[0.98]'
                      }`}
                    >
                      <span className="font-mono-code text-xs font-bold">{cell.dayNum}</span>
                      {cell.inCurrentMonth && !cell.isPast && (
                        <>
                          <span
                            className={`h-1.5 w-1.5 rounded-full sm:hidden ${
                              bookedCount > 0 ? 'bg-[#111111]' : 'bg-[#16A34A]'
                            }`}
                          />
                          <span
                            className={`font-mono-code hidden rounded px-1.5 py-0.5 text-[9px] font-semibold sm:inline-block ${
                              bookedCount > 0
                                ? 'bg-[#111111] text-white'
                                : 'bg-[#F2F1EC] text-[#57564F]'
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
          </div>
        </div>
      </section>
    </div>
  )
}
