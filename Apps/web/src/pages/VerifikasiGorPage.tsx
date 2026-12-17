import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  QrCode,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { getSportModeMeta } from '../data/media'
import type {
  BookingRecord,
  FacilityStatus,
  MultipurposeCourt,
  PageRoute,
  UserAccount,
} from '../types'
import {
  completeBookingBilling,
  formatDateISO,
  formatSlotRange,
  lookupBookingByCode,
  updateCourtStatus,
  verifyAndCheckInBooking,
} from '../lib/store'

interface VerifikasiGorPageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  currentUser: UserAccount | null
  onRefreshData: () => Promise<void>
  onNavigate: (page: PageRoute) => void
}

export const VerifikasiGorPage: React.FC<VerifikasiGorPageProps> = ({
  court,
  bookings,
  currentUser,
  onRefreshData,
  onNavigate,
}) => {
  const [codeInput, setCodeInput] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [foundBooking, setFoundBooking] = useState<BookingRecord | null>(null)

  // Camera QR Scanner state
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanTimerRef = useRef<number | null>(null)

  const todayISO = formatDateISO(new Date())
  const todayQueue = bookings.filter((b) => b.booking_date === todayISO && b.status !== 'cancelled')

  const stats = useMemo(() => {
    const total = bookings.length
    const active = bookings.filter((b) => b.status === 'active' || b.status === 'checked_in').length
    const completed = bookings.filter((b) => b.status === 'completed').length
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length
    const todayOccupied = todayQueue.length
    const todayUtilPct = Math.round((todayOccupied / 13) * 1000) / 10
    return { total, active, completed, cancelled, todayUtilPct }
  }, [bookings, todayQueue.length])

  const handleExportCsv = () => {
    const headers = ['Kode Booking', 'Tanggal', 'Jam', 'Mode Olahraga', 'Nama', 'NIM atau NIP', 'Status']
    const rows = bookings.map((b) =>
      [
        b.booking_code,
        b.booking_date,
        formatSlotRange(b.slot_hour),
        getSportModeMeta(b.sport_mode).shortLabel,
        `"${b.user_name}"`,
        b.user_identifier,
        b.status,
      ].join(','),
    )
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Laporan-GOR-BINUS-${todayISO}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const stopCamera = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current)
      scanTimerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const performLookup = async (rawCode: string) => {
    setLookupLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    const res = await lookupBookingByCode(rawCode)
    setLookupLoading(false)
    if (!res.ok) {
      setFoundBooking(null)
      setErrorMsg(res.error)
      return
    }
    setFoundBooking(res.booking)
  }

  const startCameraScanner = async () => {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser tidak mendukung akses kamera. Gunakan kolom input kode di samping.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraActive(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play()
        }
      }, 100)

      // Use native BarcodeDetector if available (Chrome/Edge/Android)
      const BarcodeDetectorCtor = (window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>
        }
      }).BarcodeDetector

      if (BarcodeDetectorCtor) {
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] })
        scanTimerRef.current = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return
          try {
            const codes = await detector.detect(videoRef.current)
            if (codes.length > 0 && codes[0].rawValue) {
              const detected = codes[0].rawValue.trim()
              setCodeInput(detected)
              stopCamera()
              await performLookup(detected)
            }
          } catch {
            // Ignore frame decode errors
          }
        }, 500)
      } else {
        setCameraError(
          'Kamera aktif, namun browser ini tidak mendukung deteksi QR otomatis. Ketik kode QR secara manual di samping.',
        )
      }
    } catch {
      setCameraError('Izin kamera ditolak atau kamera tidak tersedia. Gunakan input kode manual.')
    }
  }

  // Access Gate: ONLY User Lapangan GOR (`gor_verifier`)
  if (!currentUser || currentUser.role !== 'gor_verifier') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E6E5E0] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#0055A5] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0F172A]">
            Halaman Khusus Petugas Lapangan GOR
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57564F]">
            Halaman verifikasi dan scan QR ini hanya dapat diakses oleh akun{' '}
            <strong>User Lapangan GOR</strong> dengan email{' '}
            <code className="font-mono-code">petugas.gor@binus.ac.id</code>.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="mt-6 rounded-md bg-[#0055A5] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#004488] transition hover:bg-[#0055A5] hover:text-white"
          >
            Masuk sebagai Petugas Lapangan GOR →
          </button>
        </div>
      </div>
    )
  }

  const handleCheckIn = async () => {
    if (!foundBooking) return
    setActionLoading(true)
    setErrorMsg(null)
    const res = await verifyAndCheckInBooking({
      bookingId: foundBooking.id,
      verifierId: currentUser.id,
    })
    setActionLoading(false)
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setSuccessMsg(`QR ${foundBooking.booking_code} terverifikasi! Peserta check-in & jam billing dimulai.`)
    await onRefreshData()
    await performLookup(foundBooking.booking_code)
  }

  const handleCompleteBilling = async () => {
    if (!foundBooking) return
    setActionLoading(true)
    setErrorMsg(null)
    const res = await completeBookingBilling({
      bookingId: foundBooking.id,
      verifierId: currentUser.id,
    })
    setActionLoading(false)
    if (!res.ok) {
      setErrorMsg(res.error)
      return
    }
    setSuccessMsg(`Billing sesi ${foundBooking.booking_code} telah diselesaikan.`)
    await onRefreshData()
    await performLookup(foundBooking.booking_code)
  }

  const handleToggleCourtStatus = async (status: FacilityStatus) => {
    await updateCourtStatus(
      status,
      status === 'maintenance' ? 'Pemeliharaan oleh Petugas Lapangan GOR' : undefined,
    )
    await onRefreshData()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6E5E0] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono-code inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0055A5] uppercase">
            <QrCode className="h-3.5 w-3.5" />
            Portal Petugas Lapangan GOR · Verifikasi &amp; Billing
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            Scan QR &amp; Verifikasi Kehadiran
          </h1>
          <p className="mt-1 text-xs text-[#57564F]">
            Petugas Aktif: <strong>{currentUser.full_name}</strong> · {currentUser.identifier}
          </p>
        </div>

        {/* Quick Court Operational Status Control */}
        <div className="flex items-center gap-2 rounded-md border border-[#E6E5E0] bg-white px-3 py-2">
          <Wrench className="h-3.5 w-3.5 text-[#57564F]" />
          <span className="text-xs font-bold text-[#334155]">Status Lapangan:</span>
          {(['active', 'maintenance'] as FacilityStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => handleToggleCourtStatus(st)}
              className={`rounded px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                court.status === st
                  ? st === 'active'
                    ? 'bg-[#146C3B] text-white'
                    : 'bg-[#B91C1C] text-white'
                  : 'bg-[#F2F1EC] text-[#475569] hover:bg-[#E6E5E0]'
              }`}
            >
              {st === 'active' ? 'Aktif' : 'Maintenance'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 6 Cols: QR Camera Scanner + Manual Input */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-lg border border-[#E6E5E0] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                1. Scan QR Code Peserta atau Input Kode
              </h2>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCameraScanner}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  cameraActive
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-[#0055A5] text-white hover:bg-[#0055A5] hover:text-white'
                }`}
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" /> Matikan Kamera
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" /> Buka Scanner Kamera
                  </>
                )}
              </button>
            </div>

            {cameraActive && (
              <div className="mt-4 overflow-hidden rounded-md border border-[#0F172A] bg-black">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-56 w-full object-cover"
                />
              </div>
            )}

            {cameraError && (
              <p className="mt-3 rounded-md bg-[#FFFBEB] p-2.5 text-xs text-[#92400E]">
                {cameraError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void performLookup(codeInput)
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Ketik atau tempel kode booking, misalnya BNS-20261214-123"
                className="font-mono-code flex-1 rounded-md border border-[#D0CEC7] bg-[#FAFBFD] px-3.5 py-2.5 text-xs font-bold text-[#0F172A] uppercase focus:border-[#0055A5] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0055A5] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#004488] disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{lookupLoading ? 'Mencari...' : 'Cek Kode'}</span>
              </button>
            </form>

            {errorMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>

          {/* Today's Real-Time Verification Queue */}
          <div className="rounded-lg border border-[#E6E5E0] bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              Antrean Reservasi Hari Ini · {todayISO}
            </h2>
            {todayQueue.length === 0 ? (
              <p className="mt-4 rounded-md border border-dashed border-[#D0CEC7] py-8 text-center text-xs text-[#57564F]">
                Belum ada reservasi terdaftar pada tanggal hari ini.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {todayQueue.map((bk) => (
                  <button
                    key={bk.id}
                    type="button"
                    onClick={() => {
                      setCodeInput(bk.booking_code)
                      setFoundBooking(bk)
                      setErrorMsg(null)
                      setSuccessMsg(null)
                    }}
                    className="flex w-full items-center justify-between rounded-md border border-[#E6E5E0] bg-[#FAFBFD] px-3.5 py-2.5 text-left transition hover:border-[#0055A5]"
                  >
                    <div>
                      <div className="font-mono-code text-xs font-extrabold text-[#0F172A]">
                        {bk.booking_code} · {formatSlotRange(bk.slot_hour)} WIB
                      </div>
                      <div className="text-[11px] text-[#57564F]">
                        {bk.user_name} · {bk.user_identifier} ·{' '}
                        {getSportModeMeta(bk.sport_mode).label}
                      </div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        bk.status === 'completed'
                          ? 'bg-[#EAF7EF] text-[#146C3B]'
                          : bk.status === 'checked_in'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#EFF6FF] text-[#0B4F96]'
                      }`}
                    >
                      {bk.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 6 Cols: Verification Result & Billing Completion Control */}
        <div className="lg:col-span-6">
          <div className="rounded-lg border border-[#E6E5E0] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              2. Hasil Verifikasi &amp; Penyelesaian Billing Sesi
            </h2>

            {!foundBooking ? (
              <div className="mt-5 rounded-md border border-dashed border-[#D0CEC7] bg-[#FAFBFD] px-6 py-12 text-center">
                <ShieldCheck className="mx-auto h-8 w-8 text-[#94A3B8]" />
                <p className="mt-3 text-xs font-bold text-[#334155]">
                  Belum ada tiket QR yang dipilih
                </p>
                <p className="mt-1 text-xs text-[#57564F]">
                  Scan QR peserta, masukkan kode booking, atau klik salah satu antrean hari ini di
                  sebelah kiri.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between rounded-md bg-[#0F172A] px-4 py-3.5 text-white">
                  <div>
                    <div className="text-[10px] text-white/60 uppercase">Kode Reservasi</div>
                    <div className="font-mono-code text-lg font-extrabold text-[#93C5FD]">
                      {foundBooking.booking_code}
                    </div>
                  </div>
                  <span
                    className={`rounded px-2.5 py-1 text-xs font-extrabold uppercase ${
                      foundBooking.status === 'completed'
                        ? 'bg-[#14532D] text-[#86EFAC]'
                        : foundBooking.status === 'checked_in'
                          ? 'bg-[#92400E] text-[#FDE68A]'
                          : foundBooking.status === 'cancelled'
                            ? 'bg-[#7F1D1D] text-[#FCA5A5]'
                            : 'bg-[#0055A5] text-white'
                    }`}
                  >
                    {foundBooking.status}
                  </span>
                </div>

                <div className="space-y-2.5 rounded-md border border-[#E6E5E0] bg-[#FAFBFD] p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">Pemesan</span>
                    <span className="font-bold text-[#0F172A]">{foundBooking.user_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">NIM atau NIP</span>
                    <span className="font-mono-code font-bold text-[#0F172A]">
                      {foundBooking.user_identifier}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">Jurusan atau Unit</span>
                    <span className="font-semibold text-[#0F172A]">
                      {foundBooking.user_department ?? '-'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">No. HP</span>
                    <span className="font-mono-code font-semibold text-[#0F172A]">
                      {foundBooking.user_phone ?? '-'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E6E5E0] pt-2.5">
                    <span className="text-[#57564F]">Mode Lapangan Serbaguna</span>
                    <span className="font-extrabold text-[#0055A5]">
                      {getSportModeMeta(foundBooking.sport_mode).label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#57564F]">Tanggal &amp; Jam</span>
                    <span className="font-mono-code font-extrabold text-[#0F172A]">
                      {foundBooking.booking_date} · {formatSlotRange(foundBooking.slot_hour)} WIB
                    </span>
                  </div>
                </div>

                {/* Operational Verification & Billing Completion Buttons */}
                {foundBooking.status === 'active' && (
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCheckIn}
                      className="flex-1 rounded-md bg-[#0055A5] py-3 text-xs font-extrabold text-white transition hover:bg-[#004488] disabled:opacity-50"
                    >
                      Verifikasi QR dan Check-In
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCompleteBilling}
                      className="flex-1 rounded-md bg-[#146C3B] py-3 text-xs font-extrabold text-white transition hover:bg-[#15803D] disabled:opacity-50"
                    >
                      Verifikasi dan Selesai Billing
                    </button>
                  </div>
                )}

                {foundBooking.status === 'checked_in' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs font-semibold text-[#92400E]">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>
                        Peserta sudah Check-In dan sedang bermain. Tekan tombol di bawah setelah jam
                        billing selesai.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCompleteBilling}
                      className="w-full rounded-md bg-[#146C3B] py-3 text-xs font-extrabold text-white transition hover:bg-[#15803D] disabled:opacity-50"
                    >
                      Selesaikan Jam Billing
                    </button>
                  </div>
                )}

                {foundBooking.status === 'completed' && (
                  <div className="flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs font-bold text-[#14532D]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Terverifikasi dan Jam Billing Sudah Selesai.
                    </span>
                  </div>
                )}

                {foundBooking.status === 'cancelled' && (
                  <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs font-bold text-[#991B1B]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>Reservasi ini sudah dibatalkan dan tidak berlaku untuk check-in.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ringkasan Utilisasi & Export CSV (PRD US-06) */}
      <div className="mt-8 rounded-lg border border-[#E6E5E0] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 sm:gap-10">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
              <BarChart3 className="h-4 w-4 text-[#0055A5]" />
              <span>Ringkasan Utilisasi GOR</span>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#57564F] uppercase">Total Reservasi</div>
              <div className="tabular-nums text-lg font-extrabold text-[#0F172A]">{stats.total}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#57564F] uppercase">Aktif</div>
              <div className="tabular-nums text-lg font-extrabold text-[#0055A5]">{stats.active}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#57564F] uppercase">Selesai</div>
              <div className="tabular-nums text-lg font-extrabold text-[#146C3B]">{stats.completed}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#57564F] uppercase">Batal</div>
              <div className="tabular-nums text-lg font-extrabold text-[#B91C1C]">{stats.cancelled}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#57564F] uppercase">Utilisasi Hari Ini</div>
              <div className="tabular-nums text-lg font-extrabold text-[#0F172A]">
                {stats.todayUtilPct}%
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0055A5] px-4 py-2 text-xs font-bold text-white hover:bg-[#004488] transition hover:bg-[#0055A5] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Laporan CSV</span>
          </button>
        </div>
      </div>
    </div>
  )
}
