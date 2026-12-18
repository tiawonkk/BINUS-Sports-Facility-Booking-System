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
import { CourtMark } from './components/Logo'
import { scrollToTarget, startSmoothScroll } from './lib/motion'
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
  const [verifyCode, setVerifyCode] = useState<string | null>(null)

  const navigate = useCallback((page: PageRoute) => {
    setCurrentPage(page)
    window.location.hash = page === 'home' ? '' : `#/${page}`
    scrollToTarget(0, { immediate: true })
  }, [])

  useEffect(() => startSmoothScroll(), [])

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
      setSyncError(res.connected ? null : 'Jadwal terbaru belum termuat. Coba muat ulang.')
    } catch {
      setSyncError('Jadwal gagal dimuat. Cek koneksi internetmu.')
    }
  }, [])

  useEffect(() => {
    void refreshData()
    void restoreSessionUser().then((u) => {
      setCurrentUser(u)
      if (u?.role === 'gor_verifier' && (currentPage === 'home' || currentPage === 'booking' || currentPage === 'riwayat')) {
        navigate('jadwal')
      }
    })
  }, [refreshData]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep staff accounts off booker-only pages (Beranda, Pesan, Riwayat)
  useEffect(() => {
    if (
      currentUser?.role === 'gor_verifier' &&
      (currentPage === 'home' || currentPage === 'booking' || currentPage === 'riwayat')
    ) {
      navigate('jadwal')
    }
  }, [currentUser, currentPage, navigate])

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
    <div className="flex min-h-screen flex-col bg-ground text-ink">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        currentUser={currentUser}
        bookings={bookings}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {!isSupabaseConfigured ? (
          <div className="border-b border-line bg-warn-soft text-sm text-warn">
            <p className="wrap py-2.5">
              Database belum tersambung, jadi jadwal dan akun belum bisa dimuat. Isi
              VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di Apps/web/.env
            </p>
          </div>
        ) : (
          syncError && (
            <div className="border-b border-line bg-bad-soft text-sm text-bad">
              <div className="wrap flex items-center justify-between gap-3 py-2">
                <span>{syncError}</span>
                <button
                  type="button"
                  onClick={() => void refreshData()}
                  className="btn btn-sm border border-bad/25 bg-surface text-bad hover:bg-bad-soft"
                >
                  Coba lagi
                </button>
              </div>
            </div>
          )
        )}

        <div key={currentPage === 'profil' ? 'auth' : currentPage} className="page-enter">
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
            onRefreshData={refreshData}
            onOpenVerifyCode={(code) => {
              setVerifyCode(code)
              navigate('verifikasi')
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
            initialCode={verifyCode}
            onClearInitialCode={() => setVerifyCode(null)}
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
        </div>
      </main>

      <footer className="border-t border-line pt-10 pb-28 md:pb-10">
        <div className="wrap flex flex-col gap-6 text-sm text-ink-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-3">
            <CourtMark className="h-8 w-8 shrink-0" />
            <div>
              <div className="font-medium text-ink">BeeSports, lapangan serbaguna BINUS @Malang</div>
              <div>Kampus BINUS @Malang</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>
              Buka <span className="mono text-ink-2">06:00–19:00</span> WIB
            </span>
            <span>Check-in 15 menit sebelum main</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
