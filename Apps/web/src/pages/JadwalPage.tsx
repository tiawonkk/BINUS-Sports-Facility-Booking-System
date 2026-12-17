import React, { useMemo } from 'react'
import { ArrowRight, CalendarDays, Clock, Info, Wrench } from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  ScheduleOverride,
  UserAccount,
} from '../types'
import { computeCourtSlots, formatDateISO } from '../lib/store'

interface JadwalPageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  overrides: ScheduleOverride[]
  currentUser: UserAccount | null
  selectedDate: string
  onSelectDate: (iso: string) => void
  onPickSlotToBook: (dateISO: string, hour: number) => void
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

function buildNext7Days() {
  const out = []
  const base = new Date()
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    out.push({
      iso: formatDateISO(d),
      dayLabel: i === 0 ? 'Hari ini' : DAY_SHORT[d.getDay()],
      dayNum: d.getDate(),
      monthLabel: MONTH_SHORT[d.getMonth()],
    })
  }
  return out
}

export const JadwalPage: React.FC<JadwalPageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  selectedDate,
  onSelectDate,
  onPickSlotToBook,
}) => {
  const todayISO = formatDateISO(new Date())
  const next7Days = useMemo(() => buildNext7Days(), [])

  const slots = useMemo(
    () => computeCourtSlots(court, selectedDate, bookings, overrides, currentUser?.id ?? null),
    [court, selectedDate, bookings, overrides, currentUser?.id],
  )

  const availableCount = slots.filter((s) => s.state === 'available').length
  const occupiedCount = slots.filter(
    (s) => s.state === 'booked' || s.state === 'my_booking' || s.state === 'checked_in',
  ).length

  const slotGroups = useMemo(
    () => [
      { label: 'Sesi Pagi', range: '06:00–11:00 WIB', items: slots.filter((s) => s.hour < 11) },
      {
        label: 'Sesi Siang',
        range: '11:00–15:00 WIB',
        items: slots.filter((s) => s.hour >= 11 && s.hour < 15),
      },
      { label: 'Sesi Sore', range: '15:00–19:00 WIB', items: slots.filter((s) => s.hour >= 15) },
    ],
    [slots],
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Clean Swiss Timetable Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono-code text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
            Jadwal Real-Time · 1 Lapangan Serbaguna
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A] sm:text-3xl">
            {court.name}
          </h1>
          <p className="mt-1 text-xs text-[#475569]">
            Jam operasional <span className="font-mono-code font-semibold text-[#0F172A]">06:00–19:00 WIB</span>. Satu reservasi mengunci seluruh ruang lapangan pada jam tersebut.
          </p>
        </div>

        <div className="flex shrink-0 items-stretch divide-x divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white">
          <div className="px-4 py-2.5">
            <div className="text-[11px] font-medium text-[#64748B]">Tersedia</div>
            <div className="tabular-nums text-xl font-extrabold text-[#15803D]">
              {availableCount}
            </div>
          </div>
          <div className="px-4 py-2.5">
            <div className="text-[11px] font-medium text-[#64748B]">Terisi</div>
            <div className="tabular-nums text-xl font-extrabold text-[#0F172A]">
              {occupiedCount}
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Strip + Native Date Picker + Status Legend */}
      <div className="mt-6 rounded-lg border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {next7Days.map((d) => {
              const active = selectedDate === d.iso
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => onSelectDate(d.iso)}
                  className={`flex min-w-[78px] shrink-0 flex-col items-center rounded-md border px-2.5 py-2 transition duration-150 ${
                    active
                      ? 'border-[#0055A5] bg-[#0055A5] text-white'
                      : 'border-[#E2E8F0] bg-[#FAFBFD] text-[#0F172A] hover:border-[#94A3B8]'
                  }`}
                >
                  <span className={`text-[10px] font-semibold ${active ? 'text-white/80' : 'text-[#64748B]'}`}>
                    {d.dayLabel}
                  </span>
                  <span className="tabular-nums text-xs font-extrabold">
                    {d.dayNum} {d.monthLabel}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 text-[#0055A5]" />
            <label htmlFor="jadwal-date" className="text-xs font-semibold text-[#475569]">
              Tanggal lain:
            </label>
            <input
              id="jadwal-date"
              type="date"
              min={todayISO}
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
              className="font-mono-code h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#0F172A]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#F1F5F9] pt-3 text-[11px] font-medium text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0055A5]" /> Tiket Saya
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#94A3B8]" /> Terisi atau Berlangsung
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Maintenance
          </span>
        </div>
      </div>

      {court.status !== 'active' && (
        <div className="mt-4 flex items-center gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]">
          <Wrench className="h-4 w-4 shrink-0" />
          <span>
            Lapangan Serbaguna sedang dalam status <strong>{court.status}</strong>:{' '}
            {court.maintenance_note || 'Pemeliharaan rutin GOR.'}
          </span>
        </div>
      )}

      {/* Gestalt-Grouped Real-Time Schedule Table */}
      <div className="mt-6 space-y-6">
        {slotGroups.map((group) => (
          <div key={group.label} className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#FAFBFD] px-4 py-2.5 sm:px-5">
              <span className="text-xs font-extrabold text-[#0F172A]">{group.label}</span>
              <span className="font-mono-code text-[11px] font-medium text-[#64748B]">
                {group.range}
              </span>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {group.items.map((slot) => {
                const modeMeta = slot.booking ? getSportModeMeta(slot.booking.sport_mode) : null
                const isAvailable = slot.state === 'available'
                const isMine = slot.state === 'my_booking'

                return (
                  <div
                    key={slot.hour}
                    className={`flex flex-col justify-between gap-3 px-4 py-3.5 transition sm:flex-row sm:items-center sm:px-5 ${
                      isMine
                        ? 'bg-[#EFF6FF]/60'
                        : slot.state === 'maintenance'
                          ? 'bg-[#FEF2F2]/60'
                          : isAvailable
                            ? 'bg-white hover:bg-[#FAFBFD]'
                            : 'bg-[#FAFBFD]/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="font-mono-code flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                        <Clock className="h-4 w-4 text-[#64748B]" />
                        <span>{slot.label} WIB</span>
                      </div>

                      {slot.booking && modeMeta ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold text-white">
                            {modeMeta.label}
                          </span>
                          <span className="text-xs font-medium text-[#475569]">
                            {isMine
                              ? 'Reservasi Anda'
                              : slot.state === 'checked_in'
                                ? 'Sedang Bermain · Terverifikasi'
                                : `Dipesan · ${slot.booking.user_name}`}
                          </span>
                        </div>
                      ) : slot.state === 'maintenance' ? (
                        <span className="text-xs font-semibold text-[#B91C1C]">
                          Maintenance: {slot.maintenanceReason}
                        </span>
                      ) : slot.state === 'past' ? (
                        <span className="text-xs text-[#94A3B8]">Waktu telah berlalu</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                          Kosong · Tersedia untuk 4 mode olahraga
                        </span>
                      )}
                    </div>

                    <div>
                      {isAvailable ? (
                        <button
                          type="button"
                          onClick={() => onPickSlotToBook(selectedDate, slot.hour)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0055A5] px-4 text-xs font-bold text-white transition duration-150 hover:bg-[#004488]"
                        >
                          <span>Pilih Jam Ini</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span
                          className={`font-mono-code inline-block rounded px-2.5 py-1 text-[11px] font-bold uppercase ${
                            isMine
                              ? 'bg-[#EFF6FF] text-[#0055A5]'
                              : slot.state === 'maintenance'
                                ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                : 'bg-[#F1F5F9] text-[#64748B]'
                          }`}
                        >
                          {isMine
                            ? 'Tiket Saya'
                            : slot.state === 'checked_in'
                              ? 'Sedang Main'
                              : slot.state === 'booked'
                                ? 'Terisi'
                                : slot.state === 'maintenance'
                                  ? 'Terkunci'
                                  : 'Lewat'}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-white p-4 text-xs text-[#475569]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A5]" />
        <span>
          Jadwal di atas tersinkronisasi secara real-time. Setiap slot yang berhasil dipesan akan
          langsung mengunci seluruh ruang Lapangan Serbaguna pada jam tersebut.
        </span>
      </div>
    </div>
  )
}
