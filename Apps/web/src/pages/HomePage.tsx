import React, { useMemo, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { MEDIA, getSportModeMeta, SPORT_MODES } from '../data/media'
import type {
  BookingRecord,
  ComputedSlot,
  MultipurposeCourt,
  PageRoute,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from '../types'
import { computeCourtSlots, formatDateISO, getMonthCalendarDays } from '../lib/store'
import { gsap, motion, prefersReducedMotion, ScrollTrigger, scrollToTarget } from '../lib/motion'
import { Count } from '../components/Count'
import { TypingPill } from '../components/home/TypingPill'
import { StepsChapters } from '../components/home/StepsChapters'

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

const STATEMENT =
  'Satu lapangan serbaguna untuk basket, futsal, voli, dan bulu tangkis. Pilih jam kosong, simpan QR tiketnya, lalu tunjukkan ke petugas GOR 15 menit sebelum main.'

const FACTS: [string, string][] = [
  ['06:00–19:00', 'Jam buka setiap hari'],
  ['Rp 0', 'Untuk mahasiswa, dosen, dan staf'],
  ['1 jam', 'Satu pesanan, satu lapangan penuh'],
  ['Ring FIBA', 'Kaca tempered, garis full court'],
  ['12 m', 'Tinggi plafon untuk voli'],
  ['Net BWF', 'Standar untuk bulu tangkis'],
  ['15 menit', 'Check-in sebelum jam main'],
]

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


function slotStatus(slot: ComputedSlot): string {
  switch (slot.state) {
    case 'available':
      return 'Kosong'
    case 'my_booking':
      return 'Tiketmu'
    case 'checked_in':
      return 'Dipakai'
    case 'maintenance':
      return 'Perawatan'
    case 'past':
      return 'Lewat'
    default:
      return 'Terisi'
  }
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
  const currentHour = today.getHours()

  const upcomingDays = useMemo(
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

  const [boardDate, setBoardDate] = useState<string>(todayISO)
  const [calYear, setCalYear] = useState(today.getFullYear())
  const [calMonth, setCalMonth] = useState(today.getMonth())

  const boardSlots = useMemo(
    () => computeCourtSlots(court, boardDate, bookings, overrides, currentUser?.id ?? null),
    [court, boardDate, bookings, overrides, currentUser?.id],
  )
  const openCount = boardSlots.filter((s) => s.state === 'available').length
  const totalCount = court.close_hour - court.open_hour
  const activeMode = getSportModeMeta(selectedMode)
  const boardDay = upcomingDays.find((d) => d.iso === boardDate)
  const boardDayLabel =
    boardDay?.dayName === 'Hari ini'
      ? 'hari ini'
      : boardDay?.dayName === 'Besok'
        ? 'besok'
        : `${boardDay?.dayName ?? ''} ${boardDay?.dayNum ?? ''}`.trim()
  const showNowLegend =
    boardDate === todayISO && currentHour >= court.open_hour && currentHour < court.close_hour

  // Drop trailing weeks that hold no day of this month
  const calendarCells = useMemo(() => {
    const cells = getMonthCalendarDays(calYear, calMonth)
    while (cells.length > 28 && cells.slice(-7).every((c) => !c.inCurrentMonth)) cells.splice(-7)
    return cells
  }, [calYear, calMonth])

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of bookings) {
      if (b.status === 'active' || b.status === 'checked_in') {
        map.set(b.booking_date, (map.get(b.booking_date) ?? 0) + 1)
      }
    }
    return map
  }, [bookings])

  const shiftMonth = (delta: number) => {
    const d = new Date(calYear, calMonth + delta, 1)
    setCalYear(d.getFullYear())
    setCalMonth(d.getMonth())
  }

  const goBook = () => onNavigate(currentUser ? 'booking' : 'auth')
  const goBoard = () => {
    const el = document.getElementById('papan-jadwal')
    if (el) scrollToTarget(el, { offset: -88 })
  }

  const page = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      const mm = gsap.matchMedia()

      // Hero entrance: headline, copy, then the photo cards rise in
      gsap.from('.hero-line', { autoAlpha: 0, y: motion.distance.lg, duration: motion.duration.slow, stagger: motion.stagger })
      gsap.from('.hero-card', {
        autoAlpha: 0,
        y: motion.distance.xl,
        duration: motion.duration.crawl,
        stagger: motion.stagger,
        delay: 0.15,
      })
      gsap.from('.hero-pill', { autoAlpha: 0, y: motion.distance.md, duration: motion.duration.slow, delay: 0.6 })

      // Hero cards drift apart as the hero scrolls away
      mm.add('(min-width: 640px)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.hero-card-inner')
        const drift = [
          { x: -28, y: -40 },
          { x: -8, y: -110 },
          { x: 8, y: -80 },
          { x: 28, y: -20 },
        ]
        cards.forEach((card, i) => {
          gsap.to(card, {
            x: drift[i].x,
            y: drift[i].y,
            ease: motion.ease.none,
            scrollTrigger: { trigger: '.hero-cards', start: 'top 70%', end: 'bottom top', scrub: true },
          })
        })
      })
      // Phones: scrolling down slides the card row, and a swipe can take over at any point.
      // Only the change in scroll progress is applied, so the slide continues from wherever the user left it
      mm.add('(max-width: 639px)', () => {
        const row = page.current?.querySelector<HTMLElement>('.hero-cards-row')
        if (!row) return
        let touching = false
        let position = row.scrollLeft
        const hold = () => (touching = true)
        const release = () => (touching = false)
        row.addEventListener('touchstart', hold, { passive: true })
        row.addEventListener('touchend', release)
        row.addEventListener('touchcancel', release)

        let progress: number | null = null
        const trigger = ScrollTrigger.create({
          trigger: '.hero-cards',
          // clamp: the cards are already on screen at load, so progress must start at 0 there
          start: 'clamp(top 75%)',
          end: 'bottom 15%',
          // Layout changes shift progress without the user scrolling; that must not move the row
          onRefresh: (self) => (progress = self.progress),
          onUpdate: (self) => {
            const delta = self.progress - (progress ?? self.progress)
            progress = self.progress
            if (touching) return
            // The user swiped since the last update: carry on from their position
            if (Math.abs(row.scrollLeft - position) > 2) position = row.scrollLeft
            const max = row.scrollWidth - row.clientWidth
            position = gsap.utils.clamp(0, max, position + delta * max)
            row.scrollLeft = position
          },
        })
        progress = trigger.progress

        return () => {
          row.removeEventListener('touchstart', hold)
          row.removeEventListener('touchend', release)
          row.removeEventListener('touchcancel', release)
        }
      })

      // Statement darkens word by word
      gsap.fromTo(
        '.statement-word',
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: motion.ease.none,
          stagger: 0.1,
          scrollTrigger: { trigger: '.statement', start: 'top 80%', end: 'bottom 45%', scrub: true },
        },
      )

      // Fact strip slides on a loop; hovering pauses it
      const strip = gsap.to('.fact-track', { xPercent: -50, ease: motion.ease.none, duration: 40, repeat: -1 })
      const stripEl = document.querySelector('.fact-strip')
      const pause = () => strip.pause()
      const play = () => strip.play()
      stripEl?.addEventListener('mouseenter', pause)
      stripEl?.addEventListener('mouseleave', play)

      // Court panel grows from an inset card to the full width
      gsap.fromTo(
        '.grow-panel',
        { clipPath: 'inset(0% 6% 0% 6% round 32px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px)',
          ease: motion.ease.none,
          scrollTrigger: { trigger: '.grow-panel', start: 'top 90%', end: 'top 20%', scrub: true },
        },
      )
      gsap.from('.grow-panel-content', {
        y: motion.distance.xl,
        autoAlpha: 0,
        duration: motion.duration.crawl,
        scrollTrigger: { trigger: '.grow-panel', start: 'top 55%', once: true },
      })

      return () => {
        stripEl?.removeEventListener('mouseenter', pause)
        stripEl?.removeEventListener('mouseleave', play)
      }
    },
    { scope: page },
  )

  return (
    <div ref={page} className="w-full">
      {/* Hero: what it is, where, the hard facts, then the four modes as photographs */}
      <section className="wrap overflow-x-clip pt-10 pb-16 md:pt-14 md:pb-24">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <h1 className="hero-line text-[40px] leading-[1.05] font-semibold tracking-[-0.025em] text-ink sm:text-[56px] lg:col-span-7 lg:text-[64px]">
            Reservasi lapangan BeeSports tanpa rebutan jadwal
          </h1>
          <div className="hero-line lg:col-span-5 lg:pb-2">
            <p className="max-w-[460px] text-[17px] leading-relaxed text-ink-2">
              Satu lapangan serbaguna untuk basket, futsal, voli, dan bulu tangkis. Buka{' '}
              <span className="mono text-[15px] text-ink">06:00–19:00</span> WIB, dipesan per jam,
              gratis untuk mahasiswa, dosen, dan staf.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={goBook} className="btn btn-primary">
                Pesan lapangan
              </button>
              <button type="button" onClick={() => onNavigate('jadwal')} className="btn btn-secondary">
                Lihat jadwal
              </button>
            </div>
          </div>
        </div>

        <div className="hero-cards relative mt-10 lg:mt-12">
        <div
          role="radiogroup"
          aria-label="Mode lapangan"
          className="hero-cards-row no-scrollbar -mx-5 flex gap-4 overflow-x-auto overscroll-x-contain px-5 py-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:py-0 lg:grid-cols-4"
        >
          {SPORT_MODES.map((m) => {
            const active = m.id === selectedMode
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  onSelectMode(m.id)
                  goBoard()
                }}
                className="hero-card group w-[68vw] shrink-0 text-left sm:w-auto"
              >
                <div className="hero-card-inner will-change-transform">
                <div
                  className={`overflow-hidden rounded-[24px] ring-offset-4 ring-offset-ground transition-[box-shadow] duration-150 ${
                    active ? 'ring-2 ring-ink' : 'ring-0'
                  }`}
                >
                  <img
                    src={m.photo}
                    alt={`Bermain ${m.label.toLowerCase()} di lapangan indoor`}
                    className="aspect-[4/5] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] lg:aspect-[3/4]"
                  />
                </div>
                <div className="mt-3 flex items-start justify-between gap-3 px-1">
                  <div>
                    <div className="text-[18px] font-medium text-ink">{m.label}</div>
                    <div className="mt-0.5 text-sm text-ink-3">{m.capacity}</div>
                  </div>
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color] duration-150 ${
                      active ? 'border-ink bg-ink text-white' : 'border-line-strong text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                </div>
                </div>
              </button>
            )
          })}
        </div>
          <div className="hero-pill absolute inset-x-0 bottom-20 z-10 flex justify-center sm:bottom-24">
            <TypingPill onActivate={goBoard} />
          </div>
        </div>
      </section>

      {/* Statement read word by word, then the facts slide past */}
      <section className="overflow-x-clip pb-16 md:pb-24">
        <p className="statement wrap max-w-[1000px] text-center text-[28px] leading-[1.2] font-semibold tracking-[-0.02em] text-balance text-ink sm:text-[40px] lg:text-[48px]">
          {STATEMENT.split(' ').map((w, i) => (
            <span key={i} className="statement-word">
              {w}{' '}
            </span>
          ))}
        </p>

        <div className="fact-strip mt-14 md:mt-20" aria-label="Fakta lapangan">
          <div className="fact-track flex w-max gap-3">
            {[0, 1].map((copy) =>
              FACTS.map(([big, small]) => (
                <div
                  key={`${copy}-${big}`}
                  aria-hidden={copy === 1}
                  className="card flex w-[260px] shrink-0 flex-col gap-1 px-5 py-4"
                >
                  <span className="mono text-[20px] text-ink">{big}</span>
                  <span className="text-sm text-ink-3">{small}</span>
                </div>
              )),
            )}
          </div>
        </div>
      </section>

      {/* Slot board: today's hours, read like a scoreboard */}
      <section id="papan-jadwal" className="scroll-mt-24 pb-16 md:pb-24">
        <div className="wrap">
          <div className="card p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[36px]">
                  Jam kosong {boardDayLabel}
                </h2>
                <p className="mt-2 text-[15px] text-ink-2">
                  <Count value={openCount} className="mono text-ink" /> dari{' '}
                  <span className="mono text-ink">{totalCount}</span> jam masih bisa dipesan untuk{' '}
                  {activeMode.label.toLowerCase()}. Pilih jamnya untuk lanjut ke pemesanan.
                </p>
              </div>
              <div className="segmented no-scrollbar max-w-full overflow-x-auto" aria-label="Mode">
                {SPORT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={m.id === selectedMode}
                    onClick={() => onSelectMode(m.id)}
                    className="shrink-0"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto border-t border-line pt-6">
              {upcomingDays.map((d) => {
                const selected = d.iso === boardDate
                return (
                  <button
                    key={d.iso}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setBoardDate(d.iso)}
                    className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[background-color,color,border-color] duration-150 ${
                      selected
                        ? 'bg-ink text-white'
                        : 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    <span>{d.dayName}</span>
                    <span className={`mono text-[13px] ${selected ? 'text-white/70' : 'text-ink-3'}`}>
                      {d.dayNum}
                    </span>
                  </button>
                )
              })}
            </div>

            <ol className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7 xl:grid-cols-13">
              {boardSlots.map((slot) => {
                const available = slot.state === 'available'
                const isNow = boardDate === todayISO && slot.hour === currentHour
                const tone = available
                  ? 'border-line-strong bg-surface text-ink hover:border-ink'
                  : slot.state === 'my_booking'
                    ? 'border-transparent bg-accent-soft text-accent-ink'
                    : slot.state === 'past'
                      ? 'border-transparent bg-transparent text-ink-3/60'
                      : 'border-transparent bg-sunk text-ink-3'
                return (
                  <li key={slot.hour}>
                    <button
                      type="button"
                      disabled={!available}
                      onClick={() => onPickSlotToBook(boardDate, slot.hour, selectedMode)}
                      aria-label={`${String(slot.hour).padStart(2, '0')}:00, ${slotStatus(slot)}`}
                      className={`relative flex h-[84px] w-full flex-col justify-between overflow-hidden rounded-2xl border px-3 py-3 text-left transition-[border-color,background-color] duration-150 ${tone}`}
                    >
                      {isNow && (
                        <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-accent" aria-hidden="true" />
                      )}
                      <span className="mono text-[19px] leading-none font-medium">
                        {String(slot.hour).padStart(2, '0')}
                        <span className="opacity-50">:00</span>
                      </span>
                      <span
                        className={`text-[13px] font-medium ${available ? 'text-ok' : ''}`}
                      >
                        {slotStatus(slot)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>

            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-line pt-5 text-sm text-ink-3 sm:flex-row sm:items-center">
              {showNowLegend ? (
                <p className="flex items-center gap-2">
                  <span className="h-[3px] w-4 rounded-full bg-accent" aria-hidden="true" />
                  Garis oranye menandai jam yang sedang berjalan
                </p>
              ) : (
                <p>Satu jam memakai seluruh lapangan</p>
              )}
              <button
                type="button"
                onClick={() => onPickDateForSchedule(boardDate)}
                className="inline-flex items-center gap-1.5 self-start font-medium text-ink underline decoration-line-strong underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-ink sm:self-auto"
              >
                Buka jadwal lengkap
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* The court: one wide photograph, four modes as a spec list */}
      <section className="grow-panel bg-sand py-20 md:py-28">
        <div className="grow-panel-content wrap grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="overflow-hidden rounded-[28px] lg:col-span-6">
            <img
              src={MEDIA.courtShoes}
              alt="Pertandingan basket di lapangan indoor berlantai kayu"
              className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
            />
          </div>
          <div className="lg:col-span-6">
            <h2 className="text-[32px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[40px]">
              Satu lapangan, empat mode
            </h2>
            <p className="mt-3 max-w-[480px] text-[17px] leading-relaxed text-ink-2">
              Petugas menyiapkan ring, gawang, atau net sesuai mode yang kamu pesan.
            </p>

            <ul className="mt-8 border-t border-ink/15">
              {SPORT_MODES.map((m) => (
                <li key={m.id} className="border-b border-ink/15">
                  <button
                    type="button"
                    onClick={() => onPickModeForBooking(m.id)}
                    className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 text-left"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="text-[20px] font-medium text-ink">{m.label}</span>
                      <span className="text-sm text-ink-2">{m.capacity}</span>
                    </span>
                    <span className="row-span-2 flex h-10 w-10 items-center justify-center rounded-full border border-ink/25 text-ink transition-[background-color,border-color,color] duration-150 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                      <span className="sr-only">Pesan mode {m.label}</span>
                    </span>
                    <span className="text-[15px] text-ink-2">{m.equipment}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <StepsChapters />

      {/* Month view for planning further ahead */}
      <section className="border-t border-line py-16 md:py-24">
        <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <h2 className="text-[32px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[40px]">
              Rencanakan minggu depan
            </h2>
            <p className="mt-3 max-w-[420px] text-[17px] leading-relaxed text-ink-2">
              Angka di bawah tanggal menunjukkan berapa jam yang sudah terisi. Pilih tanggal untuk
              membuka jadwalnya.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="card p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[22px] font-semibold tracking-[-0.01em] text-ink">
                  {MONTH_NAMES[calMonth]} {calYear}
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Bulan sebelumnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 transition-[background-color,color] duration-150 hover:bg-sunk hover:text-ink"
                  >
                    <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Bulan berikutnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 transition-[background-color,color] duration-150 hover:bg-sunk hover:text-ink"
                  >
                    <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[13px] text-ink-3">
                {DAY_SHORT.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {calendarCells.map((cell) => {
                  const bookedCount = bookingsByDate.get(cell.iso) ?? 0
                  const clickable = cell.inCurrentMonth && !cell.isPast
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={!clickable}
                      onClick={() => onPickDateForSchedule(cell.iso)}
                      aria-label={`${cell.dayNum} ${MONTH_NAMES[calMonth]}${bookedCount ? `, ${bookedCount} jam terisi` : ''}`}
                      className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition-[background-color] duration-150 sm:h-14 ${
                        !cell.inCurrentMonth
                          ? 'invisible'
                          : cell.isPast
                            ? 'text-ink-3/50'
                            : cell.isToday
                              ? 'bg-ink text-white'
                              : 'text-ink hover:bg-sunk'
                      }`}
                    >
                      <span className="mono text-[15px]">{cell.dayNum}</span>
                      {clickable && bookedCount > 0 && (
                        <span className={`mono text-[11px] ${cell.isToday ? 'text-white/70' : 'text-accent-ink'}`}>
                          {bookedCount} terisi
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing band */}
      <section className="bg-ink py-20 text-white md:py-28">
        <div className="wrap flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <div>
            <h2 className="max-w-[640px] text-[36px] leading-[1.08] font-semibold tracking-[-0.025em] sm:text-[48px]">
              Kumpulkan tim, kunci jam mainnya
            </h2>
            <p className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-white/70">
              Satu jam, satu lapangan penuh. QR tiket langsung terbit setelah kamu konfirmasi.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={goBook}
              className="btn bg-ground text-ink hover:bg-white"
            >
              Pesan lapangan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="btn border border-white/25 text-white hover:border-white/60"
            >
              Lihat jadwal
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
