import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_FACILITIES, DEMO_USERS } from './data/media'
import type {
  AudiencePulse,
  BookingRecord,
  FacilityStatus,
  ScheduleOverride,
  SportsFacility,
  SportType,
  UserAccount,
} from './types'
import {
  addScheduleOverride,
  cancelBooking,
  cheerPulse,
  createBooking,
  fetchAllData,
  formatDateISO,
  postAudiencePulse,
  updateFacilityStatus,
} from './lib/store'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { SkyHero } from './components/SkyHero'
import { PanoramicStage3D } from './components/PanoramicStage3D'
import { InteractiveCourtTimeline } from './components/InteractiveCourtTimeline'
import { FannedAudienceDeck } from './components/FannedAudienceDeck'
import { AdminReportStudio } from './components/AdminReportStudio'
import { AuthRoleModal, SupabaseSetupModal } from './components/Modals'

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserAccount>(DEMO_USERS[0])
  const [facilities, setFacilities] = useState<SportsFacility[]>(DEFAULT_FACILITIES)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [overrides, setOverrides] = useState<ScheduleOverride[]>([])
  const [pulses, setPulses] = useState<AudiencePulse[]>([])
  const [dataSource, setDataSource] = useState<'supabase' | 'local'>('local')

  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('gor-basketball')
  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO())
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [dbModalOpen, setDbModalOpen] = useState(false)

  const syncData = useCallback(async () => {
    const res = await fetchAllData()
    setFacilities(res.facilities)
    setBookings(res.bookings)
    setOverrides(res.overrides)
    setPulses(res.pulses)
    setDataSource(res.source)
  }, [])

  useEffect(() => {
    void syncData()
  }, [syncData])

  // Live Supabase Realtime Subscription when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    const channel = supabase
      .channel('binus-gor-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        void syncData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sports_facilities' }, () => {
        void syncData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_overrides' }, () => {
        void syncData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audience_pulses' }, () => {
        void syncData()
      })
      .subscribe()

    return () => {
      void supabase?.removeChannel(channel)
    }
  }, [syncData])

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleJumpToCourt = (facilityId: string) => {
    setSelectedFacilityId(facilityId)
    scrollToSection('booking-stage')
  }

  const handleBookSlot = async (params: {
    facility: SportsFacility
    dateISO: string
    slotHour: number
    sparringOpen: boolean
    sparringNote: string
  }) => {
    const res = await createBooking({
      user: currentUser,
      facility: params.facility,
      dateISO: params.dateISO,
      slotHour: params.slotHour,
      sparringOpen: params.sparringOpen,
      sparringNote: params.sparringNote,
      currentBookings: bookings,
    })
    if (res.ok) {
      setBookings((prev) => [res.booking, ...prev])
    }
    return res
  }

  const handleCancelBooking = async (bookingId: string) => {
    const res = await cancelBooking(bookingId)
    if (res.ok) {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? { ...b, status: 'cancelled', cancelled_at: new Date().toISOString() }
            : b,
        ),
      )
    }
  }

  const handleUpdateFacilityStatus = async (
    facilityId: string,
    status: FacilityStatus,
    note?: string,
  ) => {
    const res = await updateFacilityStatus(facilityId, status, note)
    if (res.ok) {
      setFacilities((prev) =>
        prev.map((f) =>
          f.id === facilityId
            ? { ...f, status, maintenance_note: status === 'maintenance' ? note ?? null : null }
            : f,
        ),
      )
    }
  }

  const handleAddMaintenanceOverride = async (params: {
    facilityId: string
    dateISO: string
    slotHour: number | null
    reason: string
  }) => {
    const res = await addScheduleOverride({
      ...params,
      adminId: currentUser.id,
    })
    if (res.ok) {
      setOverrides((prev) => [res.override, ...prev])
    }
  }

  const handlePostPulse = async (sportType: SportType, message: string) => {
    const res = await postAudiencePulse({ user: currentUser, sportType, message })
    if (res.ok) {
      setPulses((prev) => [res.pulse, ...prev])
    }
  }

  const handleCheerPulse = async (pulseId: string, currentCheers: number) => {
    setPulses((prev) =>
      prev.map((p) => (p.id === pulseId ? { ...p, cheers: p.cheers + 1 } : p)),
    )
    await cheerPulse(pulseId, currentCheers)
  }

  const handleSwitchRoleByIdentifier = (identifier: string) => {
    const found = DEMO_USERS.find((u) => u.identifier === identifier)
    if (found) setCurrentUser(found)
  }

  return (
    <div className="min-h-screen w-full bg-[#F6F8FB] text-[#111318]">
      <main>
        <SkyHero
          currentUser={currentUser}
          facilities={facilities}
          bookings={bookings}
          dataSource={dataSource}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenDbModal={() => setDbModalOpen(true)}
          onJumpToCourt={handleJumpToCourt}
          onJumpToSection={scrollToSection}
        />

        <PanoramicStage3D
          facilities={facilities}
          onSelectFacility={handleJumpToCourt}
        />

        <InteractiveCourtTimeline
          facilities={facilities}
          selectedFacilityId={selectedFacilityId}
          onSelectFacility={setSelectedFacilityId}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          bookings={bookings}
          overrides={overrides}
          currentUser={currentUser}
          onBookSlot={handleBookSlot}
        />

        <FannedAudienceDeck
          facilities={facilities}
          bookings={bookings}
          pulses={pulses}
          currentUser={currentUser}
          onCancelBooking={handleCancelBooking}
          onPostPulse={handlePostPulse}
          onCheerPulse={handleCheerPulse}
          onJumpToCourt={handleJumpToCourt}
        />

        <AdminReportStudio
          currentUser={currentUser}
          facilities={facilities}
          bookings={bookings}
          onUpdateFacilityStatus={handleUpdateFacilityStatus}
          onAddMaintenanceOverride={handleAddMaintenanceOverride}
          onSwitchRole={handleSwitchRoleByIdentifier}
        />
      </main>

      {/* Clean Minimal Editorial Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#64748B] sm:flex-row sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111318] text-xs font-extrabold text-[#D4FF3F]">
              B
            </span>
            <span className="font-bold text-[#111318]">
              BINUS @Malang GOR · Sports Facility Booking System
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>06:00–19:00 WIB</span>
            <span>·</span>
            <span>Supabase Realtime Ready</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setDbModalOpen(true)}
              className="font-bold text-[#0E74D8] hover:underline"
            >
              Konfigurasi Supabase
            </button>
          </div>
        </div>
      </footer>

      <AuthRoleModal
        open={authModalOpen}
        currentUser={currentUser}
        onClose={() => setAuthModalOpen(false)}
        onSelectUser={setCurrentUser}
      />

      <SupabaseSetupModal
        open={dbModalOpen}
        dataSource={dataSource}
        onClose={() => setDbModalOpen(false)}
      />
    </div>
  )
}
