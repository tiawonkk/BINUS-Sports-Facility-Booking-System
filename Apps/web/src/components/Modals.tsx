import React, { useState } from 'react'
import { Check, Copy, Database, KeyRound, ShieldCheck, X } from 'lucide-react'
import { DEMO_USERS, ROLE_LABELS } from '../data/media'
import type { UserAccount } from '../types'
import { isSupabaseConfigured } from '../lib/supabase'

interface AuthRoleModalProps {
  open: boolean
  currentUser: UserAccount
  onClose: () => void
  onSelectUser: (user: UserAccount) => void
}

export const AuthRoleModal: React.FC<AuthRoleModalProps> = ({
  open,
  currentUser,
  onClose,
  onSelectUser,
}) => {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = identifier.trim().toLowerCase()
    if (!clean || !password.trim()) {
      setError('Email/NIM/NIP dan sandi wajib diisi.')
      return
    }
    const found = DEMO_USERS.find(
      (u) => u.identifier.toLowerCase() === clean || u.email.toLowerCase() === clean,
    )
    if (!found || password !== 'binus2026') {
      setError('Kredensial tidak valid. Gunakan akun demo di bawah dengan sandi binus2026.')
      return
    }
    setError(null)
    onSelectUser(found)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/70 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-[30px] border border-white/15 bg-white p-6 text-[#111318] shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal"
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569] transition hover:bg-[#111318] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="font-mono-code inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0E74D8] uppercase">
          <KeyRound className="h-3.5 w-3.5" />
          Multi-Role Auth · 5 Aktor PRD
        </span>
        <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#111318]">
          Masuk atau Ganti Peran Demo
        </h3>
        <p className="mt-1 text-xs text-[#64748B]">
          Pilih 1 klik aktor di bawah untuk presentasi, atau masuk manual memakai Email/NIM/NIP &amp;
          sandi <code className="font-mono-code rounded bg-[#F1F5F9] px-1.5 py-0.5">binus2026</code>.
        </p>

        {/* 1-Click 5-Actor Switcher */}
        <div className="mt-5 space-y-2">
          {DEMO_USERS.map((u) => {
            const active = u.id === currentUser.id
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onSelectUser(u)
                  onClose()
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  active
                    ? 'border-[#111318] bg-[#111318] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#111318] hover:border-[#0E74D8]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold text-white"
                    style={{ backgroundColor: u.avatar_tint }}
                  >
                    {u.full_name.charAt(0)}
                  </span>
                  <div>
                    <div className="text-sm font-bold">{u.full_name}</div>
                    <div className={`font-mono-code text-[11px] ${active ? 'text-white/70' : 'text-[#64748B]'}`}>
                      {u.identifier} · {u.email}
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                    active ? 'bg-[#D4FF3F] text-[#111318]' : 'bg-white text-[#334155]'
                  }`}
                >
                  {ROLE_LABELS[u.role]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Manual BINUS Login Form */}
        <form onSubmit={handleManualLogin} className="mt-5 border-t border-[#E2E8F0] pt-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="NIM / NIP / Email BINUS"
              className="rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-xs focus:border-[#0E74D8] focus:outline-none"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sandi (binus2026)"
              className="rounded-xl border border-[#CBD5E1] px-3.5 py-2.5 text-xs focus:border-[#0E74D8] focus:outline-none"
            />
          </div>
          {error && <p className="mt-2 text-xs font-semibold text-[#B42318]">{error}</p>}
          <button
            type="submit"
            className="mt-3 w-full rounded-full bg-[#0E74D8] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0B5FB5]"
          >
            Login Manual dengan Kredensial BINUS
          </button>
        </form>
      </div>
    </div>
  )
}

interface SupabaseSetupModalProps {
  open: boolean
  dataSource: 'supabase' | 'local'
  onClose: () => void
}

export const SupabaseSetupModal: React.FC<SupabaseSetupModalProps> = ({
  open,
  dataSource,
  onClose,
}) => {
  const [copied, setCopied] = useState(false)
  if (!open) return null

  const envTemplate = `VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR-SUPABASE-ANON-KEY`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/70 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-[30px] bg-[#111318] p-6 text-white shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal"
          className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#D4FF3F]">
          <Database className="h-3.5 w-3.5" />
          <span>{isSupabaseConfigured && dataSource === 'supabase' ? 'Supabase Connected' : 'Local Demo DB Active'}</span>
        </div>

        <h3 className="mt-3 text-2xl font-extrabold">Koneksi Database Supabase</h3>
        <p className="mt-2 text-xs leading-relaxed text-white/70">
          Web ini sudah terintegrasi penuh dengan <code className="font-mono-code text-[#D4FF3F]">@supabase/supabase-js</code>,
          Realtime Subscription, dan skema PostgreSQL anti double-booking di{' '}
          <code className="font-mono-code text-white">Apps/web/supabase/schema.sql</code>.
        </p>

        <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
            <span>
              <strong>1.</strong> Jalankan file <code className="font-mono-code text-[#D4FF3F]">Apps/web/supabase/schema.sql</code> di SQL Editor Supabase Anda.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
            <span>
              <strong>2.</strong> Buat file <code className="font-mono-code text-[#D4FF3F]">Apps/web/.env</code> lalu isi kredensial proyek Supabase:
            </span>
          </div>

          <div className="relative rounded-xl bg-[#090B10] p-3">
            <pre className="font-mono-code overflow-x-auto text-[11px] text-[#86EFAC]">
              {envTemplate}
            </pre>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(envTemplate)
                setCopied(true)
                setTimeout(() => setCopied(false), 1800)
              }}
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/20"
            >
              {copied ? <Check className="h-3 w-3 text-[#4ADE80]" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Disalin' : 'Salin'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
