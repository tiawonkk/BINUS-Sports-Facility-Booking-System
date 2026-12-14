import React, { useMemo, useState } from 'react'
import {
  BarChart3,
  Download,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react'
import type {
  BookingRecord,
  FacilityStatus,
  SportsFacility,
  UserAccount,
} from '../types'
import { buildReport, exportReportCsv, formatDateISO, formatSlotRange } from '../lib/store'
import { ROLE_LABELS } from '../data/media'

interface AdminReportStudioProps {
  currentUser: UserAccount
  facilities: SportsFacility[]
  bookings: BookingRecord[]
  onUpdateFacilityStatus: (
    facilityId: string,
    status: FacilityStatus,
    note?: string,
  ) => Promise<void>
  onAddMaintenanceOverride: (params: {
    facilityId: string
    dateISO: string
    slotHour: number | null
    reason: string
  }) => Promise<void>
  onSwitchRole: (identifier: string) => void
}

export const AdminReportStudio: React.FC<AdminReportStudioProps> = ({
  currentUser,
  facilities,
  bookings,
  onUpdateFacilityStatus,
  onAddMaintenanceOverride,
  onSwitchRole,
}) => {
  const isAdmin = currentUser.role === 'admin'
  const isManager = currentUser.role === 'facility_manager'
  const canViewReports = isAdmin || isManager

  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily')
  const [period, setPeriod] = useState<string>(() => formatDateISO())
  const [ovFacility, setOvFacility] = useState(facilities[0]?.id ?? 'gor-basketball')
  const [ovDate, setOvDate] = useState(() => formatDateISO())
  const [ovHour, setOvHour] = useState<string>('all')
  const [ovReason, setOvReason] = useState('')
  const [savingOv, setSavingOv] = useState(false)
  const [ovFeedback, setOvFeedback] = useState<string | null>(null)

  const effectivePeriod = reportType === 'daily' ? period : period.slice(0, 7)

  const report = useMemo(
    () => buildReport(facilities, bookings, reportType, effectivePeriod),
    [facilities, bookings, reportType, effectivePeriod],
  )

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ovReason.trim()) return
    setSavingOv(true)
    await onAddMaintenanceOverride({
      facilityId: ovFacility,
      dateISO: ovDate,
      slotHour: ovHour === 'all' ? null : Number(ovHour),
      reason: ovReason.trim(),
    })
    setSavingOv(false)
    setOvReason('')
    setOvFeedback('Blokir jadwal pemeliharaan berhasil diterapkan secara real-time.')
    setTimeout(() => setOvFeedback(null), 3500)
  }

  return (
    <section id="admin-studio" className="w-full bg-[#F6F8FB] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono-code inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#0E74D8] uppercase">
              <BarChart3 className="h-3.5 w-3.5" />
              Operations &amp; Utilization Studio · US-05 &amp; US-06
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#111318] sm:text-4xl">
              Kontrol Admin GOR &amp;{' '}
              <span className="font-serif-display font-normal italic text-[#0E74D8]">
                Laporan Utilisasi
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E2E8F0]/70 px-3.5 py-1.5 text-xs font-bold text-[#334155]">
              Akses Saat Ini: {ROLE_LABELS[currentUser.role]}
            </span>
            {!canViewReports && (
              <>
                <button
                  type="button"
                  onClick={() => onSwitchRole('ADM-01')}
                  className="rounded-full bg-[#111318] px-4 py-1.5 text-xs font-bold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white"
                >
                  Coba Mode Admin GOR
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchRole('MGR-01')}
                  className="rounded-full border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-bold text-[#111318] transition hover:border-[#111318]"
                >
                  Mode Facility Manager
                </button>
              </>
            )}
          </div>
        </div>

        {!canViewReports ? (
          <div className="mt-8 flex flex-col items-center justify-between gap-6 rounded-[28px] border border-[#E2E8F0] bg-white p-8 text-center sm:flex-row sm:text-left">
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EEF2F7] text-[#111318]">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#111318]">
                  Area Khusus Admin GOR &amp; Facility Manager
                </h3>
                <p className="mt-1 max-w-xl text-sm text-[#5B6475]">
                  Sesuai matriks hak akses PRD, Mahasiswa/Dosen/Staf tidak dapat memodifikasi status
                  lapangan atau mengunduh laporan agregat. Klik tombol di kanan untuk mencoba demo
                  peran <strong>Admin GOR (ADM-01)</strong> atau <strong>Facility Manager (MGR-01)</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchRole('ADM-01')}
              className="shrink-0 rounded-full bg-[#111318] px-6 py-3 text-xs font-extrabold text-[#D4FF3F] transition hover:scale-[1.02]"
            >
              Masuk sebagai Admin GOR →
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {/* Horizontal Metric Ribbon (Zero Bento — crisp typographic ledger) */}
            <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-[#111318] px-6 py-6 text-white sm:px-8">
              <div className="flex flex-wrap items-center gap-8 sm:gap-12">
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Total Reservasi
                  </div>
                  <div className="tabular-nums mt-1 text-3xl font-extrabold text-white">
                    {report.totalBookings}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Aktif / Selesai
                  </div>
                  <div className="tabular-nums mt-1 text-3xl font-extrabold text-[#4ADE80]">
                    {report.activeBookings}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Dibatalkan
                  </div>
                  <div className="tabular-nums mt-1 text-3xl font-extrabold text-[#FDA4AF]">
                    {report.cancelledBookings}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Utilisasi GOR
                  </div>
                  <div className="tabular-nums mt-1 text-3xl font-extrabold text-[#D4FF3F]">
                    {report.utilizationPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Jam Tersibuk
                  </div>
                  <div className="font-mono-code mt-1 text-lg font-extrabold text-white">
                    {report.peakHourLabel}
                  </div>
                </div>
              </div>

              {/* Period & Export Controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex rounded-full bg-white/10 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setReportType('daily')}
                    className={`rounded-full px-3.5 py-1.5 transition ${
                      reportType === 'daily' ? 'bg-[#D4FF3F] text-[#111318]' : 'text-white/75'
                    }`}
                  >
                    Harian
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportType('monthly')}
                    className={`rounded-full px-3.5 py-1.5 transition ${
                      reportType === 'monthly' ? 'bg-[#D4FF3F] text-[#111318]' : 'text-white/75'
                    }`}
                  >
                    Bulanan
                  </button>
                </div>

                <input
                  type={reportType === 'daily' ? 'date' : 'month'}
                  value={effectivePeriod}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="font-mono-code rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white focus:border-[#D4FF3F] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => exportReportCsv(report, facilities)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#111318] transition hover:bg-[#D4FF3F]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Utilization Bars per Facility + Admin Controls Split */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left 7 Cols: Facility Utilization & Status Management */}
              <div className="space-y-4 lg:col-span-7">
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-[#111318]">
                  <SlidersHorizontal className="h-4 w-4 text-[#0E74D8]" />
                  Utilisasi &amp; Status 4 Lapangan GOR
                </h3>

                {report.byFacility.map((item) => {
                  const fac = facilities.find((f) => f.id === item.facility_id)!
                  return (
                    <div
                      key={item.facility_id}
                      className="rounded-3xl border border-[#E2E8F0] bg-white p-5 transition hover:border-[#CBD5E1]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={fac.hero_photo}
                            alt={fac.name}
                            className="h-12 w-12 rounded-2xl object-cover"
                          />
                          <div>
                            <p className="text-sm font-extrabold text-[#111318]">{fac.name}</p>
                            <p className="tabular-nums text-xs text-[#64748B]">
                              {item.bookings} aktif · {item.cancelled} batal · Utilisasi{' '}
                              <strong className="text-[#111318]">{item.utilizationPct}%</strong>
                            </p>
                          </div>
                        </div>

                        {isAdmin ? (
                          <div className="flex items-center gap-1.5">
                            {(['active', 'maintenance', 'inactive'] as FacilityStatus[]).map(
                              (st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() =>
                                    onUpdateFacilityStatus(
                                      fac.id,
                                      st,
                                      st === 'maintenance'
                                        ? 'Pemeliharaan terjadwal oleh Admin GOR'
                                        : undefined,
                                    )
                                  }
                                  className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize transition ${
                                    fac.status === st
                                      ? st === 'active'
                                        ? 'bg-[#146C3B] text-white'
                                        : st === 'maintenance'
                                          ? 'bg-[#B42318] text-white'
                                          : 'bg-[#334155] text-white'
                                      : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                                  }`}
                                >
                                  {st}
                                </button>
                              ),
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3 py-1 text-[11px] font-bold text-[#475569]">
                            <ShieldCheck className="h-3.5 w-3.5" /> Read-Only ({fac.status})
                          </span>
                        )}
                      </div>

                      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(4, item.utilizationPct)}%`,
                            backgroundColor: fac.accent_hex,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Right 5 Cols: Schedule Maintenance Override (Admin only) or Transaction Ledger */}
              <div className="space-y-6 lg:col-span-5">
                {isAdmin && (
                  <form
                    onSubmit={handleOverrideSubmit}
                    className="rounded-3xl border border-[#E2E8F0] bg-white p-6"
                  >
                    <h3 className="flex items-center gap-2 text-base font-extrabold text-[#111318]">
                      <Wrench className="h-4 w-4 text-[#B42318]" />
                      Blokir Jadwal Maintenance (Override)
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Kunci slot tertentu atau seharian penuh agar tidak dapat dipesan civitas.
                    </p>

                    <div className="mt-4 space-y-3">
                      <select
                        value={ovFacility}
                        onChange={(e) => setOvFacility(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#111318]"
                      >
                        {facilities.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>

                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="date"
                          value={ovDate}
                          onChange={(e) => setOvDate(e.target.value)}
                          className="font-mono-code rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#111318]"
                        />
                        <select
                          value={ovHour}
                          onChange={(e) => setOvHour(e.target.value)}
                          className="font-mono-code rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#111318]"
                        >
                          <option value="all">Seharian Penuh</option>
                          {Array.from({ length: 13 }, (_, i) => i + 6).map((h) => (
                            <option key={h} value={String(h)}>
                              {formatSlotRange(h)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        required
                        value={ovReason}
                        onChange={(e) => setOvReason(e.target.value)}
                        placeholder="Alasan (mis: Pengecatan garis lantai / Turnamen UKM)"
                        className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#111318]"
                      />

                      <button
                        type="submit"
                        disabled={savingOv}
                        className="w-full rounded-full bg-[#111318] py-3 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#B42318] hover:text-white disabled:opacity-50"
                      >
                        {savingOv ? 'Menyimpan...' : 'Terapkan Blokir Maintenance'}
                      </button>

                      {ovFeedback && (
                        <p className="text-xs font-semibold text-[#146C3B]">{ovFeedback}</p>
                      )}
                    </div>
                  </form>
                )}

                {/* Compact Transaction Ledger */}
                <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6">
                  <h3 className="text-base font-extrabold text-[#111318]">
                    Rincian Transaksi ({report.transactions.length})
                  </h3>
                  <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {report.transactions.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#64748B]">
                        Belum ada transaksi reservasi pada periode {effectivePeriod}.
                      </p>
                    ) : (
                      report.transactions.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <span className="font-mono-code font-bold text-[#111318]">
                              {t.booking_code}
                            </span>
                            <div className="text-[11px] text-[#64748B]">
                              {t.user_name} · {formatSlotRange(t.slot_hour)}
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              t.status === 'active'
                                ? 'bg-[#EAF7EF] text-[#146C3B]'
                                : 'bg-[#FEF2F2] text-[#B42318]'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
