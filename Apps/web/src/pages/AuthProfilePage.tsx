import React, { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  QrCode,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import type { PageRoute, UserAccount } from '../types'
import { completeUserProfile, loginUser, signUpUser } from '../lib/store'
import { MEDIA } from '../data/media'

interface AuthProfilePageProps {
  mode: 'auth' | 'profil'
  currentUser: UserAccount | null
  onAuthenticated: (user: UserAccount, nextRoute: PageRoute) => void
  onNavigate: (page: PageRoute) => void
}

export const AuthProfilePage: React.FC<AuthProfilePageProps> = ({
  mode,
  currentUser,
  onAuthenticated,
  onNavigate,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login')
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Profile Completion Form
  const [fullName, setFullName] = useState(
    currentUser?.profile_completed ? currentUser.full_name : '',
  )
  const [identifier, setIdentifier] = useState(
    currentUser?.profile_completed ? currentUser.identifier : '',
  )
  const [department, setDepartment] = useState(currentUser?.department ?? '')
  const [phone, setPhone] = useState(currentUser?.phone ?? '')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await loginUser({ emailOrIdentifier: emailInput, password: passwordInput })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    if (res.user.role === 'gor_verifier') {
      onAuthenticated(res.user, 'verifikasi')
    } else if (!res.user.profile_completed) {
      onAuthenticated(res.user, 'profil')
    } else {
      onAuthenticated(res.user, 'booking')
    }
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await signUpUser({ email: emailInput, password: passwordInput })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    // Directly route newly signed-up user to Complete Profile step
    onAuthenticated(res.user, 'profil')
  }

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) return
    setLoading(true)
    setError(null)
    setSuccessMsg(null)
    const res = await completeUserProfile({
      userId: currentUser.id,
      fullName,
      identifier,
      department,
      phone,
    })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setSuccessMsg('Profil berhasil disimpan! Anda sekarang dapat memesan Lapangan Serbaguna.')
    onAuthenticated(res.user, 'booking')
  }

  // Profile Completion / Account Page
  if (mode === 'profil' && currentUser) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-5">
            <div>
              <span className="font-mono-code inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
                <UserCheck className="h-3.5 w-3.5" />
                {currentUser.profile_completed ? 'Profil Civitas Terverifikasi' : 'Langkah Wajib Sebelum Booking'}
              </span>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111318]">
                {currentUser.profile_completed ? 'Profil Akun Anda' : 'Lengkapi Profil Terlebih Dahulu'}
              </h1>
              <p className="mt-1 text-xs text-[#64748B]">
                Akun: <span className="font-mono-code text-[#111318]">{currentUser.email}</span> · Peran:{' '}
                <strong>{currentUser.role === 'gor_verifier' ? 'Petugas Lapangan GOR' : 'User Book'}</strong>
              </p>
            </div>
            <span
              className={`rounded-md px-3 py-1 text-xs font-bold ${
                currentUser.profile_completed
                  ? 'bg-[#EAF7EF] text-[#146C3B]'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {currentUser.profile_completed ? 'Profil Lengkap ✓' : 'Belum Lengkap'}
            </span>
          </div>

          {!currentUser.profile_completed && (
            <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Data profil (Nama Lengkap, NIM/NIP, Jurusan/Unit, dan No. WhatsApp/HP) digunakan
                oleh Petugas Lapangan GOR saat verifikasi QR Check-In di lokasi.
              </span>
            </div>
          )}

          <form onSubmit={handleCompleteProfile} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#334155]">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama sesuai kartu BINUSIAN"
                  className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155]">NIM / NIP</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: 2702248190 atau D5192"
                  className="font-mono-code mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155]">Jurusan / Unit Kerja</label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Contoh: Computer Science · BINUS @Malang"
                  className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155]">No. HP / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="font-mono-code mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-md bg-[#111318] px-6 py-2.5 text-xs font-extrabold text-[#D4FF3F] transition hover:bg-[#0E74D8] hover:text-white disabled:opacity-50"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Simpan Profil &amp; Lanjut Booking</span>
              </button>

              {currentUser.profile_completed && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(currentUser.role === 'gor_verifier' ? 'verifikasi' : 'booking')
                  }
                  className="rounded-md border border-[#CBD5E1] px-4 py-2.5 text-xs font-bold text-[#334155] hover:border-[#111318]"
                >
                  Kembali ke {currentUser.role === 'gor_verifier' ? 'Verifikasi GOR' : 'Booking'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    )
  }

  // Auth Page (Login / Sign Up)
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-sm lg:grid-cols-12">
        {/* Left Photographic Panel */}
        <div className="relative hidden flex-col justify-between bg-[#111318] p-8 text-white lg:col-span-5 lg:flex">
          <img
            src={MEDIA.arenaWide}
            alt="GOR BINUS @Malang"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10">
            <span className="font-mono-code inline-block rounded bg-[#D4FF3F] px-2.5 py-1 text-[10px] font-extrabold text-[#111318] uppercase">
              2 Jenis Akses Sistem
            </span>
            <h2 className="mt-4 text-2xl leading-tight font-extrabold">
              Reservasi &amp; Verifikasi Lapangan Serbaguna
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Daftar atau masuk sebagai User untuk memesan jadwal lapangan, atau masuk sebagai Admin
              GOR untuk memverifikasi kehadiran &amp; scan QR peserta.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5 border-t border-white/15 pt-5 text-xs">
            <div className="rounded-md border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 font-bold text-[#38BDF8]">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Akun User (Pemesanan Lapangan)</span>
              </div>
              <p className="font-mono-code mt-1 text-[11px] text-white/85">
                Email: mahasiswa@binus.ac.id
              </p>
              <p className="font-mono-code text-[11px] text-white/85">Sandi: binus2026</p>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login')
                  setEmailInput('mahasiswa@binus.ac.id')
                  setPasswordInput('binus2026')
                }}
                className="mt-2 rounded bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/25"
              >
                Isi Otomatis Akun User
              </button>
            </div>

            <div className="rounded-md border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 font-bold text-[#D4FF3F]">
                <QrCode className="h-3.5 w-3.5" />
                <span>Akun Admin / Petugas GOR (Scan QR)</span>
              </div>
              <p className="font-mono-code mt-1 text-[11px] text-white/85">
                Email: petugas.gor@binus.ac.id
              </p>
              <p className="font-mono-code text-[11px] text-white/85">Sandi: gorbinus2026</p>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login')
                  setEmailInput('petugas.gor@binus.ac.id')
                  setPasswordInput('gorbinus2026')
                }}
                className="mt-2 rounded bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/25"
              >
                Isi Otomatis Akun Admin GOR
              </button>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login')
                setError(null)
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-extrabold transition ${
                authTab === 'login'
                  ? 'bg-[#111318] text-white'
                  : 'bg-[#F1F5F9] text-[#475569] hover:text-[#111318]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup')
                setError(null)
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-extrabold transition ${
                authTab === 'signup'
                  ? 'bg-[#111318] text-white'
                  : 'bg-[#F1F5F9] text-[#475569] hover:text-[#111318]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Sign Up (User Book Baru)</span>
            </button>
          </div>

          <div className="mt-5">
            <h1 className="text-xl font-extrabold text-[#111318]">
              {authTab === 'login'
                ? 'Masuk ke Akun BINUS GOR'
                : 'Daftar Akun User Book Baru'}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              {authTab === 'login'
                ? 'Masuk dengan Email/NIM/NIP Anda (User Book atau Petugas Lapangan GOR).'
                : 'Buat akun baru, lalu lengkapi profil Anda agar bisa langsung memesan Lapangan Serbaguna.'}
            </p>
          </div>

          <form
            onSubmit={authTab === 'login' ? handleLogin : handleSignUp}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-[#334155]">
                {authTab === 'login' ? 'Email / NIM / NIP' : 'Email Aktif (BINUS / Pribadi)'}
              </label>
              <input
                type={authTab === 'signup' ? 'email' : 'text'}
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={
                  authTab === 'login'
                    ? 'nama@binus.ac.id atau petugas.gor@binus.ac.id'
                    : 'nama@binus.ac.id'
                }
                className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155]">Kata Sandi</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0E74D8] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0E74D8] py-3 text-xs font-extrabold text-white transition hover:bg-[#0B5FB5] disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {authTab === 'login' ? 'Masuk Sekarang' : 'Daftar & Lanjut Lengkapi Profil →'}
              </span>
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[11px] text-[#475569]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E74D8]" />
            <span>
              Seluruh reservasi &amp; status kehadiran tersinkronisasi secara real-time dengan
              proteksi anti double-booking.
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
