import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  ScanLine,
  Search,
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
import { Count } from '../components/Count'

interface VerifikasiGorPageProps {
  court: MultipurposeCourt
  bookings: BookingRecord[]
  currentUser: UserAccount | null
  initialCode?: string | null
  onClearInitialCode?: () => void
  onRefreshData: () => Promise<void>
  onNavigate: (page: PageRoute) => void
}

export const VerifikasiGorPage: React.FC<VerifikasiGorPageProps> = ({
  court,
  bookings,
  currentUser,
  initialCode,
  onClearInitialCode,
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
    a.download = `Laporan-BeeSports-${todayISO}.csv`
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

  useEffect(() => {
    if (initialCode && currentUser?.role === 'gor_verifier') {
      setCodeInput(initialCode)
      void performLookup(initialCode)
      onClearInitialCode?.()
    }
  }, [initialCode, currentUser?.role]) // eslint-disable-line react-hooks/exhaustive-deps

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
      setCameraError('Browser ini tidak bisa membuka kamera. Ketik kode booking di kolom bawah.')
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
            // A frame that fails to decode is expected while the camera moves; the next tick retries
          }
        }, 500)
      } else {
        setCameraError(
          'Kamera menyala, tapi browser ini tidak bisa membaca QR otomatis. Ketik kode booking di kolom bawah.',
        )
      }
    } catch {
      setCameraError('Izin kamera ditolak atau kamera tidak tersedia. Ketik kode booking di kolom bawah.')
    }
  }

  // Only the GOR staff account (`gor_verifier`) may use this page
  if (!currentUser || currentUser.role !== 'gor_verifier') {
    return (
      <div className="wrap py-16 md:py-24">
        <div className="card mx-auto max-w-[560px] p-8 sm:p-10">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sunk text-ink">
            <Lock className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <h1 className="mt-6 text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            Halaman ini khusus petugas GOR
          </h1>
          <p className="mt-2 text-[16px] leading-relaxed text-ink-2">
            Masuk dengan akun petugas{' '}
            <span className="mono text-[14px] text-ink">petugas.gor@binus.ac.id</span> untuk memindai
            dan memverifikasi QR.
          </p>
          <button type="button" onClick={() => onNavigate('auth')} className="btn btn-primary mt-8">
            Masuk sebagai petugas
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
    setSuccessMsg(`${foundBooking.booking_code} terverifikasi. Sesi dimulai.`)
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
    setSuccessMsg(`Sesi ${foundBooking.booking_code} selesai.`)
    await onRefreshData()
    await performLookup(foundBooking.booking_code)
  }

  const handleToggleCourtStatus = async (status: FacilityStatus) => {
    await updateCourtStatus(
      status,
      status === 'maintenance' ? 'Perawatan oleh petugas GOR' : undefined,
    )
    await onRefreshData()
  }

  const statusChip = (status: BookingRecord['status']) => {
    const map: Record<string, { label: string; tone: string }> = {
      active: { label: 'Menunggu check-in', tone: 'bg-accent-soft text-accent-ink' },
      checked_in: { label: 'Sedang main', tone: 'bg-ok-soft text-ok' },
      completed: { label: 'Selesai', tone: 'bg-sunk text-ink-2' },
      cancelled: { label: 'Dibatalkan', tone: 'bg-bad-soft text-bad' },
    }
    const s = map[status] ?? { label: status, tone: 'bg-sunk text-ink-2' }
    return <span className={`chip ${s.tone}`}>{s.label}</span>
  }

  return (
    <div className="wrap pt-10 pb-28 md:pt-14 md:pb-20">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
            Verifikasi QR
          </h1>
          <p className="mt-2 text-[16px] text-ink-2">
            Bertugas: <span className="font-medium text-ink">{currentUser.full_name}</span> ·{' '}
            <span className="mono text-[14px]">{currentUser.identifier}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-3">Lapangan</span>
          <div className="segmented" aria-label="Status lapangan">
            {(['active', 'maintenance'] as FacilityStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={court.status === st}
                onClick={() => handleToggleCourtStatus(st)}
              >
                {st === 'active' ? 'Buka' : 'Perawatan'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <section className="card p-5 sm:p-6" aria-labelledby="scan-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="scan-title" className="text-[18px] font-medium text-ink">
                Pindai atau ketik kode
              </h2>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCameraScanner}
                className={`btn btn-sm ${cameraActive ? 'btn-danger' : 'btn-secondary'}`}
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="h-4 w-4" strokeWidth={1.5} /> Matikan kamera
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" strokeWidth={1.5} /> Buka kamera
                  </>
                )}
              </button>
            </div>

            {cameraActive && (
              <div className="mt-5 overflow-hidden rounded-2xl bg-ink">
                <video ref={videoRef} playsInline muted className="h-60 w-full object-cover" />
              </div>
            )}

            {cameraError && <p className="notice mt-4 bg-warn-soft text-warn">{cameraError}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void performLookup(codeInput)
              }}
              className="mt-5 flex gap-2"
            >
              <label htmlFor="vf-code" className="sr-only">
                Kode booking
              </label>
              <input
                id="vf-code"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="BNS-20261214-123"
                className="field mono flex-1 uppercase"
              />
              <button type="submit" disabled={lookupLoading} className="btn btn-primary">
                <Search className="h-4 w-4" strokeWidth={1.5} />
                {lookupLoading ? 'Mencari' : 'Cek kode'}
              </button>
            </form>

            {errorMsg && (
              <div className="notice mt-4 bg-bad-soft text-bad" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="notice mt-4 bg-ok-soft text-ok" role="status">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{successMsg}</span>
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="queue-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="queue-title" className="text-[18px] font-medium text-ink">
                Antrean hari ini
              </h2>
              <span className="mono text-[13px] text-ink-3">{todayISO}</span>
            </div>
            {todayQueue.length === 0 ? (
              <p className="mt-4 rounded-xl bg-ground py-8 text-center text-[15px] text-ink-3">
                Belum ada pesanan untuk hari ini
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {todayQueue.map((bk) => (
                  <li key={bk.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCodeInput(bk.booking_code)
                        setFoundBooking(bk)
                        setErrorMsg(null)
                        setSuccessMsg(null)
                      }}
                      className="-mx-3 flex w-[calc(100%+24px)] items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-[background-color] duration-150 hover:bg-ground"
                    >
                      <div className="min-w-0">
                        <div className="mono text-[14px] text-ink">
                          {formatSlotRange(bk.slot_hour)} · {bk.booking_code}
                        </div>
                        <div className="truncate text-sm text-ink-3">
                          {bk.user_name} · {getSportModeMeta(bk.sport_mode).label}
                        </div>
                      </div>
                      {statusChip(bk.status)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card p-5 sm:p-6 lg:col-span-6" aria-labelledby="result-title">
          <h2 id="result-title" className="text-[18px] font-medium text-ink">
            Hasil verifikasi
          </h2>

          {!foundBooking ? (
            <div className="mt-5 rounded-2xl bg-ground px-6 py-14 text-center">
              <ScanLine className="mx-auto h-6 w-6 text-ink-3" strokeWidth={1.5} />
              <p className="mt-4 text-[16px] font-medium text-ink">Belum ada tiket dipilih</p>
              <p className="mt-1 text-[15px] text-ink-3">
                Pindai QR, ketik kode booking, atau pilih dari antrean hari ini.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-4 text-white">
                <div>
                  <div className="text-sm text-white/60">Kode booking</div>
                  <div className="mono text-[19px]">{foundBooking.booking_code}</div>
                </div>
                {statusChip(foundBooking.status)}
              </div>

              <dl className="divide-y divide-line border-y border-line text-[15px]">
                {[
                  ['Pemesan', foundBooking.user_name, false],
                  ['NIM atau NIP', foundBooking.user_identifier, true],
                  ['Jurusan atau unit', foundBooking.user_department ?? '-', false],
                  ['Nomor HP', foundBooking.user_phone ?? '-', true],
                  ['Mode', getSportModeMeta(foundBooking.sport_mode).label, false],
                  [
                    'Tanggal dan jam',
                    `${foundBooking.booking_date} · ${formatSlotRange(foundBooking.slot_hour)} WIB`,
                    true,
                  ],
                ].map(([label, value, mono]) => (
                  <div key={label as string} className="flex justify-between gap-4 py-3">
                    <dt className="text-ink-3">{label}</dt>
                    <dd className={`text-right text-ink ${mono ? 'mono text-[14px]' : ''}`}>{value}</dd>
                  </div>
                ))}
              </dl>

              {foundBooking.status === 'active' && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCheckIn}
                    className="btn btn-primary flex-1"
                  >
                    Verifikasi dan mulai sesi
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCompleteBilling}
                    className="btn btn-secondary flex-1"
                  >
                    Verifikasi dan langsung selesai
                  </button>
                </div>
              )}

              {foundBooking.status === 'checked_in' && (
                <div className="space-y-3">
                  <p className="notice bg-ok-soft text-ok">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span>Sudah check-in dan sedang main. Tutup sesi setelah jam main selesai.</span>
                  </p>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCompleteBilling}
                    className="btn btn-primary w-full"
                  >
                    Tutup sesi
                  </button>
                </div>
              )}

              {foundBooking.status === 'completed' && (
                <p className="notice bg-sunk text-ink-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Sudah terverifikasi dan sesi sudah ditutup.</span>
                </p>
              )}

              {foundBooking.status === 'cancelled' && (
                <p className="notice bg-bad-soft text-bad">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>Pesanan ini sudah dibatalkan dan tidak bisa dipakai check-in.</span>
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="report-title">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-10">
            <h2 id="report-title" className="text-[18px] font-medium text-ink">
              Laporan pemakaian
            </h2>
            <dl className="grid grid-cols-3 gap-6 sm:flex sm:gap-10">
              {[
                ['Total', stats.total, 'text-ink', 0, ''],
                ['Aktif', stats.active, 'text-ink', 0, ''],
                ['Selesai', stats.completed, 'text-ink', 0, ''],
                ['Batal', stats.cancelled, 'text-ink', 0, ''],
                ['Terpakai hari ini', stats.todayUtilPct, 'text-accent-ink', 1, '%'],
              ].map(([label, value, tone, decimals, suffix]) => (
                <div key={label as string}>
                  <dt className="text-sm text-ink-3">{label}</dt>
                  <dd className={`mono text-[24px] leading-tight ${tone}`}>
                    <Count value={value as number} decimals={decimals as number} suffix={suffix as string} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <button type="button" onClick={handleExportCsv} className="btn btn-secondary self-start lg:self-auto">
            <Download className="h-4 w-4" strokeWidth={1.5} />
            Unduh CSV
          </button>
        </div>
      </section>
    </div>
  )
}
