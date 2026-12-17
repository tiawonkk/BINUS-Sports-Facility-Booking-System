import React, { useMemo, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Wrench,
} from 'lucide-react'
import { SPORT_MODES } from '../data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  PageRoute,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from '../types'
import { computeCourtSlots, formatDateISO } from '../lib/store'

interface HomePageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount | null
  onNavigate: (page: PageRoute) => void
  onPickDateForSchedule: (dateISO: string) => void
  onPickModeForBooking: (mode: SportMode) => void
  onPickQuickSlot: (dateISO: string, mode: SportMode, hour: number) => void
}

const DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

function buildNext7Days(): {
  iso: string
  dayLabel: string
  dayNum: number
  monthLabel: string
  isToday: boolean
}[] {
  const out = []
  const base = new Date()
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    out.push({
      iso: formatDateISO(d),
      dayLabel: i === 0 ? 'Hari ini' : DAY_SHORT[d.getDay()],
      dayNum: d.getDate(),
      monthLabel: MONTH_SHORT[d.getMonth()],
      isToday: i === 0,
    })
  }
  return out
}

export const HomePage: React.FC<HomePageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  onNavigate,
  onPickDateForSchedule,
  onPickModeForBooking,
  onPickQuickSlot,
}) => {
  const next7Days = useMemo(() => buildNext7Days(), [])
  const [quickDate, setQuickDate] = useState<string>(() => next7Days[0].iso)
  const [quickMode, setQuickMode] = useState<SportMode>('basketball')
  const [previewMode, setPreviewMode] = useState<SportMode>('basketball')

  const quickSlots = useMemo(
    () => computeCourtSlots(court, quickDate, bookings, overrides, currentUser?.id ?? null),
    [court, quickDate, bookings, overrides, currentUser?.id],
  )

  const openSlotsSelectedDay = quickSlots.filter((s) => s.state === 'available').length
  const totalDailySlots = court.close_hour - court.open_hour

  // Gestalt time-of-day grouping (Miller's Law chunking)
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

  const activePreview = SPORT_MODES.find((m) => m.id === previewMode) ?? SPORT_MODES[0]

  return (
    <div className="w-full">
      {/* SECTION 1: Compact Live Utility Header + Above-the-Fold Quick Slot Matrix */}
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]">
              <span
                className={`h-2 w-2 rounded-full ${
                  court.status === 'active' ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
              <span>
                {court.status === 'active'
                  ? 'Lapangan Serbaguna Aktif'
                  : 'Lapangan dalam Pemeliharaan'}
              </span>
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-mono-code text-[#475569]">06:00–19:00 WIB</span>
            </div>

            <h1 className="mt-4 text-3xl leading-[1.12] font-extrabold tracking-[-0.03em] text-[#0F172A] sm:text-4xl lg:text-[42px]">
              Booking Lapangan Serbaguna GOR BINUS @Malang.
            </h1>

            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[#475569]">
              Satu ruang lapangan serbaguna untuk Basket, Futsal, Voli, dan Bulu Tangkis. Pilih
              mode olahraga, tanggal, lalu klik jam kosong di bawah untuk langsung mengunci sesi 1
              jam tanpa bentrok.
            </p>
          </div>

          {/* Live Numeric Readout (Swiss Metric Bar) */}
          <div className="flex shrink-0 items-stretch divide-x divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white">
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[#64748B]">Slot Kosong</div>
              <div className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#0055A5]">
                {openSlotsSelectedDay}
                <span className="text-sm font-semibold text-[#94A3B8]">/{totalDailySlots}</span>
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-[11px] font-medium text-[#64748B]">Biaya Civitas</div>
              <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#15803D]">
                Gratis
              </div>
            </div>
            <div className="hidden px-4 py-3 sm:block">
              <div className="text-[11px] font-medium text-[#64748B]">Check-In QR</div>
              <div className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#0F172A]">
                15 <span className="text-xs font-semibold text-[#64748B]">mnt</span>
              </div>
            </div>
          </div>
        </div>

        {/* ABOVE-THE-FOLD LIVE QUICK-BOOKING MATRIX (Hick + Fitts + Jakob + Gestalt) */}
        <div className="mt-8 rounded-lg border border-[#E2E8F0] bg-white">
          {/* Top Control Bar: Sport Mode Pills + Full Schedule Link */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih mode olahraga">
              {SPORT_MODES.map((m) => {
                const active = quickMode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setQuickMode(m.id)}
                    className={`h-9 rounded-md px-3.5 text-xs font-bold transition duration-150 ${
                      active
                        ? 'bg-[#0055A5] text-white'
                        : 'border border-[#E2E8F0] bg-white text-[#334155] hover:border-[#94A3B8] hover:text-[#0F172A]'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => onPickDateForSchedule(quickDate)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0055A5] transition hover:underline"
            >
              <CalendarDays className="h-4 w-4" />
              <span>Lihat Detail Jadwal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 7-Day Horizontal Date Strip (Fitts's Law >= 44px targets) */}
          <div className="border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 sm:px-6">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {next7Days.map((d) => {
                const selected = quickDate === d.iso
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setQuickDate(d.iso)}
                    className={`flex min-w-[82px] shrink-0 flex-col items-center justify-center rounded-md border px-3 py-2 text-center transition duration-150 ${
                      selected
                        ? 'border-[#0055A5] bg-[#0055A5] text-white'
                        : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-semibold ${
                        selected ? 'text-white/80' : 'text-[#64748B]'
                      }`}
                    >
                      {d.dayLabel}
                    </span>
                    <span className="tabular-nums mt-0.5 text-sm font-extrabold">
                      {d.dayNum} {d.monthLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Maintenance Alert if Active */}
          {court.status !== 'active' && (
            <div className="mx-4 mt-4 flex items-center gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B] sm:mx-6">
              <Wrench className="h-4 w-4 shrink-0" />
              <span>
                Lapangan sedang tidak beroperasi: {court.maintenance_note || 'Pemeliharaan rutin.'}
              </span>
            </div>
          )}

          {/* Gestalt-Grouped Slot Matrix (Pagi / Siang / Sore) */}
          <div className="divide-y divide-[#F1F5F9] p-4 sm:p-6">
            {slotGroups.map((group) => (
              <div
                key={group.label}
                className="grid grid-cols-1 gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-12 md:items-start"
              >
                <div className="md:col-span-2 md:pt-2">
                  <div className="text-xs font-extrabold text-[#0F172A]">{group.label}</div>
                  <div className="font-mono-code mt-0.5 text-[11px] text-[#64748B]">
                    {group.range}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:col-span-10 lg:grid-cols-5">
                  {group.items.map((slot) => {
                    const isAvailable = slot.state === 'available'
                    const isMine = slot.state === 'my_booking'
                    return (
                      <button
                        key={slot.hour}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onPickQuickSlot(quickDate, quickMode, slot.hour)}
                        className={`flex min-h-[52px] flex-col items-start justify-center rounded-md border px-3 py-2 text-left transition duration-150 ${
                          isAvailable
                            ? 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#0055A5] hover:bg-[#EFF6FF]'
                            : isMine
                              ? 'cursor-default border-[#BFDBFE] bg-[#EFF6FF] text-[#0055A5]'
                              : 'cursor-not-allowed border-[#F1F5F9] bg-[#F3F5F8] text-[#94A3B8]'
                        }`}
                      >
                        <span className="font-mono-code text-xs font-bold">{slot.label}</span>
                        <span
                          className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold ${
                            isAvailable
                              ? 'text-[#15803D]'
                              : isMine
                                ? 'text-[#0055A5]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {isAvailable && <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />}
                          {isAvailable
                            ? 'Tersedia'
                            : isMine
                              ? 'Tiket Saya'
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
            ))}
          </div>

          {/* Bottom Utility Footer inside Matrix */}
          <div className="flex flex-col justify-between gap-3 border-t border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-xs text-[#64748B] sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0055A5]" />
              <span>
                Klik slot <strong>Tersedia</strong> untuk langsung menuju konfirmasi booking.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'booking' : 'auth')}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0055A5] px-4 text-xs font-bold text-white transition hover:bg-[#004488]"
            >
              <span>{currentUser ? 'Buka Halaman Booking' : 'Masuk untuk Booking'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: Editorial Asymmetric Facility Spec (1 Court, 4 Convertible Modes) */}
      <section className="border-t border-[#E2E8F0] bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-code text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
                Spesifikasi Fasilitas
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A]">
                Satu Ruang Serbaguna, Empat Konfigurasi
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <MapPin className="h-3.5 w-3.5 text-[#0055A5]" />
              <span>{court.location}</span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left 5 Cols: Clean Editorial Photograph */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F3F5F8]">
                <img
                  src={activePreview.photo}
                  alt={activePreview.label}
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-white px-4 py-3">
                  <div>
                    <div className="text-sm font-extrabold text-[#0F172A]">
                      {activePreview.label}
                    </div>
                    <div className="text-xs text-[#64748B]">{activePreview.capacity}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPickModeForBooking(activePreview.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0055A5] px-3.5 text-xs font-bold text-white transition hover:bg-[#004488]"
                  >
                    <span>Booking Mode Ini</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Crisp Hairline Specification Rows (Zero Card-in-Card) */}
            <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0] lg:col-span-7">
              {SPORT_MODES.map((m, idx) => {
                const selected = previewMode === m.id
                return (
                  <div
                    key={m.id}
                    onClick={() => setPreviewMode(m.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setPreviewMode(m.id)}
                    className={`flex cursor-pointer flex-col justify-between gap-3 px-4 py-4 transition duration-150 sm:flex-row sm:items-center ${
                      selected ? 'bg-[#EFF6FF]/60' : 'bg-white hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`font-mono-code mt-0.5 text-xs font-bold ${
                          selected ? 'text-[#0055A5]' : 'text-[#94A3B8]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-extrabold text-[#0F172A]">{m.label}</h3>
                          <span className="font-mono-code text-[11px] font-medium text-[#64748B]">
                            · {m.capacity}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569]">{m.equipment}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onPickModeForBooking(m.id)
                      }}
                      className="shrink-0 self-start rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#0055A5] hover:text-[#0055A5] sm:self-center"
                    >
                      Pilih Mode
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Minimalist 4-Step Booking Guide (Miller's Law, Clean Hairline Grid) */}
      <section className="border-t border-[#E2E8F0] bg-[#FAFBFD] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-code text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
                Alur Reservasi
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A]">
                Cara Booking dalam 4 Langkah
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
              <Clock className="h-3.5 w-3.5 text-[#0055A5]" />
              <span>Konfirmasi instan dengan QR Check-In</span>
            </div>
          </div>

          <ol className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01',
                title: 'Masuk & Lengkapi Profil',
                desc: 'Login akun User Book lalu isi Nama Lengkap, NIM atau NIP, Jurusan, dan No. HP.',
              },
              {
                num: '02',
                title: 'Pilih Mode & Slot Jam',
                desc: 'Pilih Basket, Futsal, Voli, atau Bulu Tangkis pada slot 1 jam antara 06:00–19:00 WIB.',
              },
              {
                num: '03',
                title: 'Simpan Tiket QR',
                desc: 'Dapatkan kode booking QR resmi beserta pengingat otomatis 15 menit sebelum bermain.',
              },
              {
                num: '04',
                title: 'Verifikasi di Petugas GOR',
                desc: 'Tunjukkan QR saat tiba di lapangan agar petugas memverifikasi dan menyelesaikan billing.',
              },
            ].map((step) => (
              <li key={step.num} className="border-t-2 border-[#0F172A] pt-4">
                <span className="font-mono-code text-xs font-bold text-[#0055A5]">{step.num}</span>
                <h3 className="mt-2 text-sm font-extrabold text-[#0F172A]">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
