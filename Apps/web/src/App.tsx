import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_COURT } from './data/media'
import type {
  BookingRecord,
  MultipurposeCourt,
  PageRoute,
  ScheduleOverride,
  SportMode,
  UserAccount,
} from './types'
import {
  clearSessionUser,
  fetchAllData,
  formatDateISO,
  restoreSessionUser,
} from './lib/store'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import { Navbar } from './components/Navbar'
import { HomePage } from './pages/HomePage'
import { JadwalPage } from './pages/JadwalPage'
import { BookingPage } from './pages/BookingPage'
import { RiwayatPage } from './pages/RiwayatPage'
import { VerifikasiGorPage } from './pages/VerifikasiGorPage'
import { AuthProfilePage } from './pages/AuthProfilePage'

const VALID_ROUTES: PageRoute[] = [
  'home',
  'jadwal',
  'booking',
  'riwayat',
  'verifikasi',
  'auth',
  'profil',
]

function getRouteFromHash(): PageRoute {
  const raw = window.location.hash.replace(/^#\/?/, '') as PageRoute
  return VALID_ROUTES.includes(raw) ? raw : 'home'
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() => getRouteFromHash())
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null)
  const [court, setCourt] = useState<MultipurposeCourt>(DEFAULT_COURT)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [overrides, setOverrides] = useState<ScheduleOverride[]>([])
  const [syncError, setSyncError] = useState<string | null>(null)

  const [selectedDate, setSelectedDate] = useState<string>(() => formatDateISO())
  const [selectedMode, setSelectedMode] = useState<SportMode>('basketball')
  const [preselectedHour, setPreselectedHour] = useState<number | null>(null)

  const navigate = useCallback((page: PageRoute) => {
    setCurrentPage(page)
    window.location.hash = page === 'home' ? '' : `#/${page}`
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const onHashChange = () => setCurrentPage(getRouteFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const refreshData = useCallback(async () => {
    try {
      const res = await fetchAllData()
      setCourt(res.court)
      setBookings(res.bookings)
      setOverrides(res.overrides)
      setSyncError(res.connected ? null : 'Koneksi data sedang tidak stabil. Coba muat ulang.')
    } catch {
      setSyncError('Gagal memuat jadwal terbaru. Periksa koneksi internet Anda.')
    }
  }, [])

  useEffect(() => {
    void refreshData()
    void restoreSessionUser().then((u) => setCurrentUser(u))
  }, [refreshData])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    const channel = supabase
      .channel('binus-gor-v2-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        void refreshData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sports_facilities' }, () => {
        void refreshData()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_overrides' }, () => {
        void refreshData()
      })
      .subscribe()

    return () => {
      void supabase?.removeChannel(channel)
    }
  }, [refreshData])

  const handleLogout = () => {
    clearSessionUser()
    setCurrentUser(null)
    navigate('home')
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9F9F8] text-[#111111]">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        currentUser={currentUser}
        bookings={bookings}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {syncError && (
          <div className="border-b border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <span>{syncError}</span>
              <button
                type="button"
                onClick={() => void refreshData()}
                className="rounded-md bg-[#991B1B] px-3 py-1 text-[11px] font-semibold text-white transition duration-150 active:scale-[0.98]"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        )}

        {currentPage === 'home' && (
          <HomePage
            court={court}
            bookings={bookings}
            overrides={overrides}
            currentUser={currentUser}
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
            onNavigate={navigate}
            onPickDateForSchedule={(iso) => {
              setSelectedDate(iso)
              navigate('jadwal')
            }}
            onPickSlotToBook={(iso, hour, mode) => {
              setSelectedDate(iso)
              setSelectedMode(mode)
              setPreselectedHour(hour)
              navigate('booking')
            }}
            onPickModeForBooking={(mode) => {
              setSelectedMode(mode)
              navigate('booking')
            }}
          />
        )}

        {currentPage === 'jadwal' && (
          <JadwalPage
            court={court}
            bookings={bookings}
            overrides={overrides}
            currentUser={currentUser}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onPickSlotToBook={(iso, hour) => {
              setSelectedDate(iso)
              setPreselectedHour(hour)
              navigate('booking')
            }}
          />
        )}

        {currentPage === 'booking' && (
          <BookingPage
            court={court}
            bookings={bookings}
            overrides={overrides}
            currentUser={currentUser}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
            preselectedHour={preselectedHour}
            onClearPreselectedHour={() => setPreselectedHour(null)}
            onBookingCreated={(bk) => setBookings((prev) => [...prev, bk])}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'riwayat' && (
          <RiwayatPage
            bookings={bookings}
            currentUser={currentUser}
            onBookingCancelled={(id) =>
              setBookings((prev) =>
                prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
              )
            }
            onNavigate={navigate}
          />
        )}

        {currentPage === 'verifikasi' && (
          <VerifikasiGorPage
            court={court}
            bookings={bookings}
            currentUser={currentUser}
            onRefreshData={refreshData}
            onNavigate={navigate}
          />
        )}

        {(currentPage === 'auth' || currentPage === 'profil') && (
          <AuthProfilePage
            mode={currentPage}
            currentUser={currentUser}
            onAuthenticated={(user, nextRoute) => {
              setCurrentUser(user)
              navigate(nextRoute)
            }}
            onNavigate={navigate}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E5E0] bg-[#F9F9F8] pt-8 pb-24 md:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-[#57564F] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#111111] text-[11px] font-extrabold text-white">
              B<span className="text-[#0057FF]">.</span>
            </span>
            <span className="font-semibold text-[#111111]">
              BINUS @Malang GOR · Lapangan Serbaguna
            </span>
          </div>
          <div className="font-mono-code flex flex-wrap items-center gap-3 text-[11px] text-[#85847C]">
            <span>06:00–19:00 WIB</span>
            <span>·</span>
            <span>CHECK-IN QR 15 MENIT SEBELUM MULAI</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
