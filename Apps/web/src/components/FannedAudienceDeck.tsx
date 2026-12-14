import React, { useState } from 'react'
import {
  Calendar,
  Flame,
  Heart,
  Send,
  Sparkles,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react'
import { MEDIA, ROLE_LABELS } from '../data/media'
import type {
  AudiencePulse,
  BookingRecord,
  SportsFacility,
  SportType,
  UserAccount,
} from '../types'
import { formatSlotRange } from '../lib/store'

interface FannedAudienceDeckProps {
  facilities: SportsFacility[]
  bookings: BookingRecord[]
  pulses: AudiencePulse[]
  currentUser: UserAccount
  onCancelBooking: (bookingId: string) => Promise<void>
  onPostPulse: (sportType: SportType, message: string) => Promise<void>
  onCheerPulse: (pulseId: string, currentCheers: number) => Promise<void>
  onJumpToCourt: (facilityId: string) => void
}

const FAN_CARDS_META = [
  {
    id: 'fan-1',
    facilityId: 'gor-basketball',
    title: 'Basket 5v5',
    subtitle: 'Zona A · Maple Court',
    photo: MEDIA.basketball3,
    tint: '#7C3AED',
  },
  {
    id: 'fan-2',
    facilityId: 'gor-futsal',
    title: 'Futsal Clash',
    subtitle: 'Zona B · Interlock Vinyl',
    photo: MEDIA.futsal2,
    tint: '#F43F5E',
  },
  {
    id: 'fan-3',
    facilityId: 'gor-volleyball',
    title: 'Voli Spike',
    subtitle: 'Zona C · High Ceiling',
    photo: MEDIA.volleyball2,
    tint: '#0EA5E9',
  },
  {
    id: 'fan-4',
    facilityId: 'gor-badminton',
    title: 'Badminton Rally',
    subtitle: 'Zona D · BWF Cushion',
    photo: MEDIA.badminton2,
    tint: '#22C55E',
  },
  {
    id: 'fan-5',
    facilityId: 'gor-basketball',
    title: 'Campus Huddle',
    subtitle: 'Komunitas UKM BINUS',
    photo: MEDIA.campusHuddle,
    tint: '#F59E0B',
  },
]

export const FannedAudienceDeck: React.FC<FannedAudienceDeckProps> = ({
  facilities,
  bookings,
  pulses,
  currentUser,
  onCancelBooking,
  onPostPulse,
  onCheerPulse,
  onJumpToCourt,
}) => {
  const [hoveredFan, setHoveredFan] = useState<number>(2)
  const [pulseText, setPulseText] = useState('')
  const [pulseSport, setPulseSport] = useState<SportType>('basketball')
  const [sendingPulse, setSendingPulse] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [ticketFilter, setTicketFilter] = useState<'all' | 'active' | 'cancelled'>('all')

  const myBookings = bookings.filter((b) => b.user_id === currentUser.id)
  const filteredMyBookings = myBookings.filter((b) =>
    ticketFilter === 'all' ? true : b.status === ticketFilter,
  )
  const openSparringSessions = bookings.filter((b) => b.status === 'active' && b.sparring_open)

  const handleSendPulse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pulseText.trim()) return
    setSendingPulse(true)
    await onPostPulse(pulseSport, pulseText)
    setPulseText('')
    setSendingPulse(false)
  }

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId)
    await onCancelBooking(bookingId)
    setCancellingId(null)
  }

  return (
    <section
      id="audience-deck"
      className="relative w-full overflow-hidden bg-[#0E1015] py-20 text-white sm:py-28"
    >
      <div className="bg-film-grain pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
        {/* Part 1: Ref 3 Identity-Inspired Fanned 3D Overlapping Card Deck */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold tracking-[0.15em] text-[#D4FF3F] uppercase">
            <Users className="h-3.5 w-3.5" />
            Interactive Audience &amp; Open Sparring Deck
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Main Bareng,{' '}
            <span className="font-serif-display font-normal italic text-[#D4FF3F]">
              Terhubung
            </span>{' '}
            di Satu GOR
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/65">
            Arahkan kursor atau sentuh tumpukan kartu foto di bawah untuk mengeksplorasi sesi aktif,
            kirim ajakan sparring, dan kelola E-Receipt Anda.
          </p>
        </div>

        {/* Interactive Fanned 3D Card Deck (Ref 3 inspired) */}
        <div className="stage-perspective relative mx-auto mt-12 flex h-[310px] max-w-4xl items-end justify-center sm:h-[350px]">
          {FAN_CARDS_META.map((card, idx) => {
            const center = 2
            const offset = idx - center
            const isHovered = hoveredFan === idx
            const rotate = offset * 8.5
            const translateX = offset * 125
            const translateY = Math.abs(offset) * 20 - (isHovered ? 34 : 0)
            const scale = isHovered ? 1.08 : 0.96

            return (
              <button
                key={card.id}
                type="button"
                onMouseEnter={() => setHoveredFan(idx)}
                onFocus={() => setHoveredFan(idx)}
                onClick={() => onJumpToCourt(card.facilityId)}
                className="group absolute bottom-0 h-[250px] w-[195px] cursor-pointer overflow-hidden rounded-[26px] border border-white/25 text-left transition-all duration-300 ease-out sm:h-[295px] sm:w-[230px]"
                style={{
                  transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotate}deg) scale(${scale})`,
                  zIndex: isHovered ? 30 : 10 - Math.abs(offset),
                  boxShadow: isHovered
                    ? `0 28px 65px -12px ${card.tint}88`
                    : '0 20px 45px -15px rgba(0,0,0,0.75)',
                }}
              >
                <img
                  src={card.photo}
                  alt={card.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(180deg, ${card.tint}33 0%, rgba(14,16,21,0.2) 45%, rgba(14,16,21,0.92) 100%)`,
                  }}
                />
                <div className="absolute top-3 left-3">
                  <span className="rounded-full bg-[#111318]/75 px-2.5 py-1 text-[10px] font-bold text-[#D4FF3F] backdrop-blur-md">
                    Klik → Booking
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-4">
                  <h3 className="text-lg font-extrabold text-white">{card.title}</h3>
                  <p className="text-xs text-white/75">{card.subtitle}</p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Part 2: Split Interactive Audience Pulse Wall + My E-Receipts & History */}
        <div className="mt-16 grid grid-cols-1 gap-8 border-t border-white/10 pt-14 lg:grid-cols-12">
          {/* Left 6 Cols: Live Audience Sparring Pulse (Interactive!) */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <Flame className="h-5 w-5 text-[#D4FF3F]" />
                  Audience Court Pulse
                </h3>
                <p className="mt-1 text-xs text-white/60">
                  Kirim ajakan sparring atau beri semangat ke tim yang sedang main hari ini.
                </p>
              </div>
              <span className="font-mono-code rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#D4FF3F]">
                {openSparringSessions.length} Open Sparring
              </span>
            </div>

            {/* Interactive Post Bar */}
            <form onSubmit={handleSendPulse} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <select
                value={pulseSport}
                onChange={(e) => setPulseSport(e.target.value as SportType)}
                aria-label="Pilih cabang olahraga"
                className="rounded-2xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-xs font-bold text-white focus:border-[#D4FF3F] focus:outline-none"
              >
                <option value="basketball" className="text-[#111318]">
                  Basket
                </option>
                <option value="futsal" className="text-[#111318]">
                  Futsal
                </option>
                <option value="volleyball" className="text-[#111318]">
                  Voli
                </option>
                <option value="badminton" className="text-[#111318]">
                  Bulu Tangkis
                </option>
              </select>
              <input
                type="text"
                value={pulseText}
                onChange={(e) => setPulseText(e.target.value)}
                maxLength={120}
                placeholder={`Tulis ajakan sparring sebagai ${currentUser.full_name.split(' ')[0]}...`}
                className="flex-1 rounded-2xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs text-white placeholder:text-white/45 focus:border-[#D4FF3F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingPulse || !pulseText.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#D4FF3F] px-5 py-2.5 text-xs font-extrabold text-[#111318] transition hover:bg-[#c8f72c] disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Kirim</span>
              </button>
            </form>

            {/* Live Pulse Stream */}
            <div className="mt-5 space-y-3">
              {pulses.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-white/20"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-white">{p.author_name}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/70">
                        {ROLE_LABELS[p.author_role]}
                      </span>
                      <span className="rounded-full bg-[#D4FF3F]/15 px-2 py-0.5 text-[10px] font-bold text-[#D4FF3F] uppercase">
                        {p.sport_type}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/85">{p.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCheerPulse(p.id, p.cheers)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-bold text-white transition hover:border-[#D4FF3F] hover:text-[#D4FF3F]"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    <span className="tabular-nums">{p.cheers}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right 6 Cols: My Tickets & Booking History (PRD US-04) */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-extrabold text-white">
                  <Ticket className="h-5 w-5 text-[#38BDF8]" />
                  Tiket &amp; Riwayat Saya
                </h3>
                <p className="mt-1 text-xs text-white/60">
                  Akun aktif: {currentUser.full_name} ({currentUser.identifier})
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-white/8 p-1 text-[11px] font-bold">
                {(['all', 'active', 'cancelled'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTicketFilter(tab)}
                    className={`rounded-full px-3 py-1 capitalize transition ${
                      ticketFilter === tab
                        ? 'bg-white text-[#111318]'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {tab === 'all' ? 'Semua' : tab === 'active' ? 'Aktif' : 'Dibatalkan'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {filteredMyBookings.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-10 text-center">
                  <Sparkles className="mx-auto h-7 w-7 text-white/40" />
                  <p className="mt-3 text-sm font-bold text-white">Belum ada reservasi di filter ini</p>
                  <p className="mt-1 text-xs text-white/55">
                    Pilih lapangan dan jam bermain di atas untuk menerbitkan E-Receipt pertama Anda.
                  </p>
                </div>
              ) : (
                filteredMyBookings.map((bk) => {
                  const fac = facilities.find((f) => f.id === bk.facility_id)
                  const isActive = bk.status === 'active'
                  return (
                    <div
                      key={bk.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-white/[0.05] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={fac?.hero_photo ?? MEDIA.arenaWide}
                          alt={fac?.name ?? 'GOR'}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-xs font-bold text-[#D4FF3F]">
                              {bk.booking_code}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isActive
                                  ? 'bg-[#14532D] text-[#86EFAC]'
                                  : 'bg-white/10 text-white/55'
                              }`}
                            >
                              {bk.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-bold text-white">
                            {fac?.name ?? bk.facility_id}
                          </p>
                          <p className="font-mono-code mt-0.5 flex items-center gap-1.5 text-xs text-white/65">
                            <Calendar className="h-3 w-3" />
                            {bk.booking_date} · {formatSlotRange(bk.slot_hour)} WIB
                          </p>
                        </div>
                      </div>

                      {isActive && (
                        <button
                          type="button"
                          disabled={cancellingId === bk.id}
                          onClick={() => handleCancel(bk.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-200 transition hover:bg-red-500/25 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{cancellingId === bk.id ? 'Membatalkan...' : 'Batalkan Slot'}</span>
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
