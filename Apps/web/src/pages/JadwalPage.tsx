import React, { useMemo } from 'react'
import { ArrowRight, CalendarDays, Clock, Wrench } from 'lucide-react'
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

export const JadwalPage: React.FC<JadwalPageProps> = ({
  court,
  bookings,
  overrides,
  currentUser,
  selectedDate,
  onSelectDate,
  onPickSlotToBook,
}) => {
  const today = useMemo(() => new Date(), [])
  const todayISO = formatDateISO(today)

  const quickDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
        return {
          iso: formatDateISO(d),
          dayName: i === 0 ? 'Hari ini' : DAY_SHORT[d.getDay()],
          dayNum: d.getDate(),
        }
      }),
    [today],
  )

  const slots = useMemo(
    () => computeCourtSlots(court, selectedDate, bookings, overrides, currentUser?.id ?? null),
    [court, selectedDate, bookings, overrides, currentUser?.id],
  )

  const availableCount = slots.filter((s) => s.state === 'available').length
  const occupiedCount = slots.filter(
    (s) => s.state === 'booked' || s.state === 'my_booking' || s.state === 'checked_in',
  ).length

  const groups = useMemo(
    () => [
      { title: 'Sesi Pagi', range: '06:00–11:00 WIB', items: slots.filter((s) => s.hour < 11) },
      {
        title: 'Sesi Siang',
        range: '11:00–15:00 WIB',
        items: slots.filter((s) => s.hour >= 11 && s.hour < 15),
      },
      { title: 'Sesi Sore', range: '15:00–19:00 WIB', items: slots.filter((s) => s.hour >= 15) },
    ],
    [slots],
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Editorial Top Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#ECEEF2] pb-7 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono-code text-[11px] font-semibold text-[#0284C7] uppercase">
            Jadwal Real-Time · 1 Lapangan Serbaguna
          </div>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-[-0.03em] text-[#1F2937]">
            {court.name}
          </h1>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#64748B]">
            Operasional <span className="font-mono-code font-semibold text-[#1F2937]">06:00–19:00 WIB</span>.
            Satu reservasi otomatis mengunci seluruh ruang lapangan pada jam tersebut.
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <div className="font-mono-code text-[10px] font-medium text-[#64748B] uppercase">
              Kosong
            </div>
            <div className="font-mono-code text-2xl font-bold text-[#15803D]">{availableCount}</div>
          </div>
          <div className="h-8 w-px bg-[#ECEEF2]" />
          <div>
            <div className="font-mono-code text-[10px] font-medium text-[#64748B] uppercase">
              Terisi
            </div>
            <div className="font-mono-code text-2xl font-bold text-[#1F2937]">{occupiedCount}</div>
          </div>
        </div>
      </div>

      {/* 7-Day Strip + Native Date Picker */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#ECEEF2] bg-white p-4 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {quickDays.map((d) => {
            const active = d.iso === selectedDate
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onSelectDate(d.iso)}
                className={`flex min-w-[66px] flex-col items-center rounded-lg border px-3 py-2 transition duration-150 active:scale-[0.98] ${
                  active
                    ? 'border-[#0284C7] bg-[#0284C7] text-white'
                    : 'border-[#ECEEF2] bg-[#FFFFFF] text-[#1F2937] hover:border-[#1F2937]'
                }`}
              >
                <span className={`text-[10px] font-medium ${active ? 'text-white/85' : 'text-[#64748B]'}`}>
                  {d.dayName}
                </span>
                <span className="font-mono-code mt-0.5 text-sm font-bold">{d.dayNum}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5 border-t border-[#ECEEF2] pt-3 lg:border-t-0 lg:pt-0">
          <CalendarDays className="h-4 w-4 text-[#64748B]" />
          <label htmlFor="jadwal-date" className="text-xs font-semibold text-[#64748B]">
            Tanggal lain:
          </label>
          <input
            id="jadwal-date"
            type="date"
            min={todayISO}
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="font-mono-code h-9 rounded-lg border border-[#ECEEF2] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#1F2937]"
          />
        </div>
      </div>

      {court.status !== 'active' && (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]">
          <Wrench className="h-4 w-4 shrink-0" />
          <span>
            Lapangan Serbaguna sedang dalam status <strong>{court.status}</strong>:{' '}
            {court.maintenance_note || 'Pemeliharaan rutin GOR.'}
          </span>
        </div>
      )}

      {/* Grouped Swiss Timetable */}
      <div className="mt-8 space-y-8">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-[#1F2937] uppercase">
                {group.title}
              </h2>
              <span className="font-mono-code text-[11px] text-[#64748B]">{group.range}</span>
            </div>

            <div className="divide-y divide-[#ECEEF2] overflow-hidden rounded-xl border border-[#ECEEF2] bg-white">
              {group.items.map((slot) => {
                const modeMeta = slot.booking ? getSportModeMeta(slot.booking.sport_mode) : null
                const isAvailable = slot.state === 'available'

                return (
                  <div
                    key={slot.hour}
                    className={`flex flex-col justify-between gap-3 px-4 py-3.5 transition duration-150 sm:flex-row sm:items-center ${
                      slot.state === 'my_booking'
                        ? 'bg-[#E0F2FE]/60'
                        : isAvailable
                          ? 'bg-white hover:bg-[#FFFFFF]'
                          : 'bg-[#FFFFFF]/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="font-mono-code flex w-36 items-center gap-2 text-sm font-bold text-[#1F2937]">
                        <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                        <span>{slot.label}</span>
                      </div>

                      {slot.booking && modeMeta ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#1F2937] px-2 py-0.5 text-[11px] font-semibold text-white">
                            {modeMeta.shortLabel}
                          </span>
                          <span className="text-xs font-medium text-[#64748B]">
                            {slot.state === 'my_booking'
                              ? 'Reservasi Anda'
                              : slot.state === 'checked_in'
                                ? 'Sedang Bermain · Terverifikasi'
                                : `Dipesan · ${slot.booking.user_name}`}
                          </span>
                        </div>
                      ) : slot.state === 'maintenance' ? (
                        <span className="text-xs font-medium text-[#B91C1C]">
                          Maintenance · {slot.maintenanceReason}
                        </span>
                      ) : slot.state === 'past' ? (
                        <span className="text-xs text-[#64748B]">Waktu sudah lewat</span>
                      ) : (
                        <span className="text-xs font-medium text-[#15803D]">
                          Tersedia untuk semua mode olahraga
                        </span>
                      )}
                    </div>

                    <div className="w-full sm:w-auto">
                      {isAvailable ? (
                        <button
                          type="button"
                          onClick={() => onPickSlotToBook(selectedDate, slot.hour)}
                          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-4 text-xs font-semibold text-white transition duration-150 hover:bg-[#0369A1] active:scale-[0.98] sm:h-10 sm:w-auto"
                        >
                          <span>Pilih Jam Ini</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="font-mono-code inline-flex h-8 items-center rounded-md border border-[#ECEEF2] bg-white px-2.5 text-[10px] font-semibold text-[#64748B] uppercase">
                          {slot.state === 'my_booking'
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
    </div>
  )
}
