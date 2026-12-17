import React, { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { PageRoute, UserAccount } from '../types'
import { completeUserProfile, loginUser, signUpUser } from '../lib/store'
import { CourtMark } from '../components/Logo'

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
    setSuccessMsg('Profil tersimpan. Sekarang kamu bisa memesan lapangan.')
    onAuthenticated(res.user, 'booking')
  }

  const errorBox = error && (
    <div className="notice bg-bad-soft text-bad" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span>{error}</span>
    </div>
  )

  // Profile completion and account page
  if (mode === 'profil' && currentUser) {
    const isVerifier = currentUser.role === 'gor_verifier'
    return (
      <div className="wrap pt-10 pb-28 md:pt-14 md:pb-20">
        <div className="mx-auto max-w-[720px]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[36px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[44px]">
                {currentUser.profile_completed ? 'Profil' : 'Lengkapi profilmu'}
              </h1>
              <p className="mt-2 text-[16px] text-ink-2">
                <span className="mono text-[14px]">{currentUser.email}</span> ·{' '}
                {isVerifier ? 'Petugas GOR' : 'Pemesan'}
              </p>
            </div>
            <span
              className={`chip ${
                currentUser.profile_completed ? 'bg-ok-soft text-ok' : 'bg-accent-soft text-accent-ink'
              }`}
            >
              {currentUser.profile_completed ? 'Lengkap' : 'Belum lengkap'}
            </span>
          </div>

          {!currentUser.profile_completed && (
            <p className="mt-6 text-[15px] leading-relaxed text-ink-2">
              Petugas GOR mencocokkan nama, NIM atau NIP, jurusan, dan nomor HP ini dengan QR tiketmu
              saat check-in.
            </p>
          )}

          <form onSubmit={handleCompleteProfile} className="card mt-8 space-y-5 p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="pf-name" className="field-label">
                  Nama lengkap
                </label>
                <input
                  id="pf-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sesuai kartu BINUSIAN"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="pf-id" className="field-label">
                  NIM atau NIP
                </label>
                <input
                  id="pf-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="2702248190"
                  className="field mono"
                />
              </div>
              <div>
                <label htmlFor="pf-dept" className="field-label">
                  Jurusan atau unit kerja
                </label>
                <input
                  id="pf-dept"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science"
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="pf-phone" className="field-label">
                  Nomor HP atau WhatsApp
                </label>
                <input
                  id="pf-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xx xxxx xxxx"
                  className="field mono"
                />
              </div>
            </div>

            {errorBox}

            {successMsg && (
              <div className="notice bg-ok-soft text-ok" role="status">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                Simpan profil
              </button>
              {currentUser.profile_completed && (
                <button
                  type="button"
                  onClick={() => onNavigate(isVerifier ? 'verifikasi' : 'booking')}
                  className="btn btn-secondary"
                >
                  {isVerifier ? 'Kembali ke verifikasi' : 'Kembali ke pemesanan'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    )
  }

  const demoAccounts = [
    {
      title: 'Pemesan',
      note: 'Memesan lapangan',
      email: 'mahasiswa@binus.ac.id',
      password: 'binus2026',
    },
    {
      title: 'Petugas GOR',
      note: 'Memindai dan memverifikasi QR',
      email: 'petugas.gor@binus.ac.id',
      password: 'gorbinus2026',
    },
  ]

  // Sign in and sign up
  return (
    <div className="wrap pt-10 pb-28 md:pt-14 md:pb-20">
      <div className="mx-auto grid max-w-[1000px] grid-cols-1 overflow-hidden rounded-[28px] border border-line bg-surface lg:grid-cols-12">
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="segmented" aria-label="Pilih masuk atau daftar">
            <button
              type="button"
              aria-pressed={authTab === 'login'}
              onClick={() => {
                setAuthTab('login')
                setError(null)
              }}
            >
              Masuk
            </button>
            <button
              type="button"
              aria-pressed={authTab === 'signup'}
              onClick={() => {
                setAuthTab('signup')
                setError(null)
              }}
            >
              Daftar
            </button>
          </div>

          <h1 className="mt-8 text-[32px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            {authTab === 'login' ? 'Masuk ke akunmu' : 'Buat akun baru'}
          </h1>
          <p className="mt-2 text-[16px] text-ink-2">
            {authTab === 'login'
              ? 'Pakai email, NIM, atau NIP.'
              : 'Setelah daftar, lengkapi profil lalu kamu bisa langsung memesan.'}
          </p>

          <form onSubmit={authTab === 'login' ? handleLogin : handleSignUp} className="mt-8 space-y-5">
            <div>
              <label htmlFor="au-id" className="field-label">
                {authTab === 'login' ? 'Email, NIM, atau NIP' : 'Email'}
              </label>
              <input
                id="au-id"
                type={authTab === 'signup' ? 'email' : 'text'}
                required
                autoComplete={authTab === 'signup' ? 'email' : 'username'}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="nama@binus.ac.id"
                className="field"
              />
            </div>

            <div>
              <label htmlFor="au-pw" className="field-label">
                Kata sandi
              </label>
              <input
                id="au-pw"
                type="password"
                required
                minLength={6}
                autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="field"
              />
            </div>

            {errorBox}

            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
              {authTab === 'login' ? 'Masuk' : 'Daftar'}
            </button>
          </form>
        </div>

        <div className="flex flex-col justify-between gap-8 bg-ink p-6 text-white sm:p-10 lg:col-span-5">
          <div>
            <CourtMark variant="inverted" className="h-11 w-11" />
            <h2 className="mt-6 text-[22px] font-semibold tracking-[-0.01em]">Akun demo</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/70">
              Dua peran untuk mencoba alurnya: pemesan dan petugas GOR.
            </p>
          </div>

          <ul className="divide-y divide-white/10 border-y border-white/10">
            {demoAccounts.map((acc) => (
              <li key={acc.email} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <div className="text-[16px] font-medium">{acc.title}</div>
                  <div className="text-sm text-white/60">{acc.note}</div>
                  <div className="mono mt-1 truncate text-[13px] text-white/80">{acc.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login')
                    setError(null)
                    setEmailInput(acc.email)
                    setPasswordInput(acc.password)
                  }}
                  className="btn btn-sm shrink-0 border border-white/25 text-white hover:border-white/60"
                >
                  Pakai akun ini
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
