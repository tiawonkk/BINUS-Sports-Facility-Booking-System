import React, { useMemo } from 'react'
import { Wrench } from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type {
  BookingRecord,
  ComputedSlot,
  MultipurposeCourt,
  ScheduleOverride,
  UserAccount,
} from '../types'
import { computeCourtSlots, formatDateISO } from '../lib/store'
import { Count } from '../components/Count'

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

function describeSlot(slot: ComputedSlot): { text: string; tone: string } {
  const mode = slot.booking ? getSportModeMeta(slot.booking.sport_mode).label : ''
  switch (slot.state) {
    case 'available':
      return { text: 'Kosong, bisa untuk semua mode', tone: 'text-ok' }
    case 'my_booking':
      return { text: `${mode} · pesananmu`, tone: 'text-accent-ink' }
    case 'checked_in':
      return { text: `${mode} · sedang dipakai`, tone: 'text-ink-2' }
    case 'booked':
      return { text: `${mode} · dipesan ${slot.booking?.user_name ?? ''}`.trim(), tone: 'text-ink-2' }
    case 'maintenance':
      return { text: `Perawatan · ${slot.maintenanceReason ?? ''}`, tone: 'text-bad' }
    default:
      return { text: 'Sudah lewat', tone: 'text-ink-3' }
  }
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
  const today = useMemo(() => new Date(), [])
  const todayISO = formatDateISO(today)

  const quickDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
        return {
          iso: formatDateISO(d),
          dayName: i === 0 ? 'Hari ini' : i === 1 ? 'Besok' : DAY_SHORT[d.getDay()],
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
      { title: 'Pagi', range: '06:00–11:00', items: slots.filter((s) => s.hour < 11) },
      { title: 'Siang', range: '11:00–15:00', items: slots.filter((s) => s.hour >= 11 && s.hour < 15) },
      { title: 'Sore', range: '15:00–19:00', items: slots.filter((s) => s.hour >= 15) },
    ],
    [slots],
  )

  return (
    <div className="wrap pt-10 pb-20 md:pt-14">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
            Jadwal lapangan
          </h1>
          <p className="mt-2 max-w-[640px] text-[17px] leading-relaxed text-ink-2">
            Buka <span className="mono text-[15px] text-ink">06:00–19:00</span> WIB. Satu pesanan
            memakai seluruh lapangan selama 1 jam.
          </p>
        </div>

        <dl className="flex gap-8">
          <div>
            <dt className="text-sm text-ink-3">Kosong</dt>
            <dd className="mono text-[32px] leading-none text-ok"><Count value={availableCount} /></dd>
          </div>
          <div>
            <dt className="text-sm text-ink-3">Terisi</dt>
            <dd className="mono text-[32px] leading-none text-ink"><Count value={occupiedCount} /></dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 flex flex-col justify-between gap-4 border-y border-line py-4 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {quickDays.map((d) => {
            const active = d.iso === selectedDate
            return (
              <button
                key={d.iso}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(d.iso)}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,border-color] duration-150 ${
                  active
                    ? 'bg-ink text-white'
                    : 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                }`}
              >
                <span>{d.dayName}</span>
                <span className={`mono text-[13px] ${active ? 'text-white/70' : 'text-ink-3'}`}>
                  {d.dayNum}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="jadwal-date" className="text-sm text-ink-3">
            Tanggal lain
          </label>
          <input
            id="jadwal-date"
            type="date"
            min={todayISO}
            value={selectedDate}
            onChange={(e) => onSelectDate(e.target.value)}
            className="field mono h-10 w-auto text-sm"
          />
        </div>
      </div>

      {court.status !== 'active' && (
        <div className="notice mt-6 bg-bad-soft text-bad">
          <Wrench className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
          <span>
            Lapangan sedang dalam perawatan. {court.maintenance_note || 'Perawatan rutin GOR'}
          </span>
        </div>
      )}

      <div className="mt-10 space-y-10">
        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`sesi-${group.title}`}>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id={`sesi-${group.title}`} className="text-[20px] font-medium text-ink">
                {group.title}
              </h2>
              <span className="mono text-[13px] text-ink-3">{group.range} WIB</span>
            </div>

            <ul className="card divide-y divide-line overflow-hidden">
              {group.items.map((slot) => {
                const isAvailable = slot.state === 'available'
                const { text, tone } = describeSlot(slot)
                return (
                  <li
                    key={slot.hour}
                    className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                      slot.state === 'my_booking' ? 'bg-accent-soft/50' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                      <span
                        className={`mono w-32 text-[15px] ${slot.state === 'past' ? 'text-ink-3' : 'text-ink'}`}
                      >
                        {slot.label}
                      </span>
                      <span className={`text-[15px] ${tone}`}>{text}</span>
                    </div>

                    {isAvailable && (
                      <button
                        type="button"
                        onClick={() => onPickSlotToBook(selectedDate, slot.hour)}
                        className="btn btn-secondary btn-sm w-full sm:w-auto"
                      >
                        Pesan jam ini
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
