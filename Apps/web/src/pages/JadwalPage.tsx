import React, { useMemo } from 'react'
import { ArrowRight, CalendarDays, Clock, Info, Wrench } from 'lucide-react'
import { getSportModeMeta, MEDIA } from '../data/media'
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

  const slots = useMemo(
    () => computeCourtSlots(court, selectedDate, bookings, overrides, currentUser?.id ?? null),
    [court, selectedDate, bookings, overrides, currentUser?.id],
  )

  const availableCount = slots.filter((s) => s.state === 'available').length
  const occupiedCount = slots.filter(
    (s) => s.state === 'booked' || s.state === 'my_booking' || s.state === 'checked_in',
  ).length

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#111318] p-6 text-white sm:p-8">
        <img
          src={MEDIA.arenaWide}
          alt={court.name}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono-code inline-flex items-center gap-1.5 rounded bg-[#D4FF3F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#111318] uppercase">
              Jadwal Real-Time · 1 Lapangan Serbaguna
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {court.name}
            </h1>
            <p className="mt-1 text-xs text-white/75">
              Jam operasional <span className="font-mono-code font-bold text-white">06:00–19:00 WIB</span> (13 slot per hari). Satu reservasi mengunci seluruh
              ruang lapangan pada jam tersebut.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-md border border-white/15 bg-white/10 px-4 py-2 backdrop-blur-sm">
              <div className="text-[10px] font-semibold text-white/70 uppercase">Tersedia</div>
              <div className="tabular-nums text-xl font-extrabold text-[#D4FF3F]">
                {availableCount}
              </div>
            </div>
            <div className="rounded-md border border-white/15 bg-white/10 px-4 py-2 backdrop-blur-sm">
              <div className="text-[10px] font-semibold text-white/70 uppercase">Terisi</div>
              <div className="tabular-nums text-xl font-extrabold text-white">{occupiedCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Date Selector & Legend Bar */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-4 w-4 text-[#0E74D8]" />
          <label htmlFor="jadwal-date" className="text-xs font-bold text-[#334155]">
            Pilih Tanggal:
          </label>
          <input
            id="jadwal-date"
            type="date"
            min={todayISO}
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="font-mono-code rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#111318] focus:border-[#0E74D8] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#16A34A]" /> Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0E74D8]" /> Tiket Saya
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#111318]" /> Terisi / Berlangsung
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" /> Maintenance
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

      {/* 13-Slot Real-Time Schedule List */}
      <div className="mt-6 space-y-2.5">
        {slots.map((slot) => {
          const modeMeta = slot.booking ? getSportModeMeta(slot.booking.sport_mode) : null
          const isAvailable = slot.state === 'available'

          return (
            <div
              key={slot.hour}
              className={`flex flex-col justify-between gap-3 rounded-lg border px-4 py-3.5 transition sm:flex-row sm:items-center ${
                isAvailable
                  ? 'border-[#E2E8F0] bg-white hover:border-[#0E74D8]'
                  : slot.state === 'my_booking'
                    ? 'border-[#0E74D8]/40 bg-[#EBF5FF]'
                    : slot.state === 'checked_in'
                      ? 'border-[#111318]/25 bg-[#F1F5F9]'
                      : slot.state === 'maintenance'
                        ? 'border-[#FECACA] bg-[#FEF2F2]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="font-mono-code flex items-center gap-2 text-sm font-extrabold text-[#111318]">
                  <Clock className="h-4 w-4 text-[#64748B]" />
                  <span>{slot.label} WIB</span>
                </div>

                {slot.booking && modeMeta ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: modeMeta.accentHex }}
                    >
                      {modeMeta.label}
                    </span>
                    <span className="text-xs font-semibold text-[#334155]">
                      {slot.state === 'my_booking'
                        ? 'Reservasi Anda'
                        : slot.state === 'checked_in'
                          ? 'Sedang Bermain (Verified QR)'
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
                  <span className="text-xs font-semibold text-[#15803D]">
                    Kosong · Tersedia untuk Basket / Futsal / Voli / Bulu Tangkis
                  </span>
                )}
              </div>

              <div>
                {isAvailable ? (
                  <button
                    type="button"
                    onClick={() => onPickSlotToBook(selectedDate, slot.hour)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#111318] px-4 py-2 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white"
                  >
                    <span>Pilih Jam Ini</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="font-mono-code rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-[10px] font-bold text-[#64748B] uppercase">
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

      <div className="mt-6 flex items-start gap-2 rounded-md border border-[#E2E8F0] bg-white p-3.5 text-xs text-[#475569]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0E74D8]" />
        <span>
          Data jadwal di atas diambil langsung secara real-time dari tabel{' '}
          <code className="font-mono-code">bookings</code> Supabase. Jika belum ada pengguna yang
          memesan pada tanggal terpilih, semua slot mendatang akan tampil kosong.
        </span>
      </div>
    </div>
  )
}
