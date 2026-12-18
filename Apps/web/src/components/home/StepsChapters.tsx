import React, { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle2 } from 'lucide-react'
import { gsap, motion, prefersReducedMotion, ScrollTrigger } from '../../lib/motion'

const STEPS = [
  {
    short: 'Profil',
    title: 'Masuk dan isi profil',
    desc: 'Nama, NIM atau NIP, jurusan, dan nomor HP. Petugas memakai data ini saat check-in.',
  },
  {
    short: 'Pilih jam',
    title: 'Pilih mode dan jam',
    desc: 'Satu pesanan memakai seluruh lapangan selama 1 jam, jadi jadwal tidak bisa bentrok.',
  },
  {
    short: 'QR tiket',
    title: 'Simpan QR tiket',
    desc: 'QR terbit begitu kamu konfirmasi. Bagikan ke grup tim lewat WhatsApp.',
  },
  {
    short: 'Check-in',
    title: 'Check-in 15 menit sebelum main',
    desc: 'Tunjukkan QR ke petugas GOR. Petugas menutup sesi setelah jam main selesai.',
  },
]

/* Small product views, one per step, built from the app's own pieces with sample data */
const VisualProfile = () => (
  <div className="card w-full max-w-[420px] p-6">
    <div className="text-[15px] font-medium text-ink">Profil</div>
    <dl className="mt-4 space-y-3">
      {[
        ['Nama lengkap', 'Nadia Putri Rahma', false],
        ['NIM', '2702311457', true],
        ['Jurusan', 'Computer Science', false],
        ['Nomor HP', '0812 3344 5566', true],
      ].map(([k, v, mono]) => (
        <div key={k as string}>
          <dt className="text-[13px] text-ink-3">{k}</dt>
          <dd className={`mt-1 rounded-xl border border-line-strong px-4 py-2.5 text-[15px] text-ink ${mono ? 'mono text-[14px]' : ''}`}>
            {v}
          </dd>
        </div>
      ))}
    </dl>
  </div>
)

const VisualSlots = () => (
  <div className="card w-full max-w-[420px] p-6">
    <div className="flex items-center justify-between">
      <div className="text-[15px] font-medium text-ink">Futsal · Jumat 18</div>
      <span className="chip bg-sunk text-ink-2">Sore</span>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-2">
      {[
        ['15:00', 'Terisi', 'bg-sunk text-ink-3 border-transparent'],
        ['16:00', 'Dipilih', 'bg-ink text-white border-ink'],
        ['17:00', 'Kosong', 'bg-surface text-ink border-line-strong'],
        ['18:00', 'Kosong', 'bg-surface text-ink border-line-strong'],
      ].map(([h, s, tone]) => (
        <div key={h} className={`rounded-xl border px-4 py-3 ${tone}`}>
          <div className="mono text-[15px]">{h}</div>
          <div className={`text-[13px] ${s === 'Kosong' ? 'text-ok' : s === 'Dipilih' ? 'text-white/70' : ''}`}>{s}</div>
        </div>
      ))}
    </div>
    <div className="btn btn-primary mt-4 w-full">Konfirmasi dan terbitkan QR</div>
  </div>
)

const VisualTicket = () => (
  <div className="card w-full max-w-[360px] overflow-hidden">
    <div className="bg-ink p-5 text-white">
      <div className="text-sm text-white/70">Tiket terbit</div>
      <div className="mt-1 text-[20px] font-semibold">Futsal</div>
      <div className="mono text-[13px] text-white/70">2026-12-18 · 16:00–17:00 WIB</div>
    </div>
    <div className="flex flex-col items-center p-6">
      <div className="rounded-2xl border border-line p-3">
        <QRCodeSVG value="BNS-20261218-014" size={136} level="M" />
      </div>
      <div className="mono mt-3 text-[15px] text-ink">BNS-20261218-014</div>
    </div>
  </div>
)

const VisualCheckIn = () => (
  <div className="card w-full max-w-[420px] p-6">
    <div className="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white">
      <div>
        <div className="text-[13px] text-white/60">Kode booking</div>
        <div className="mono text-[17px]">BNS-20261218-014</div>
      </div>
      <span className="chip bg-ok-soft text-ok">Sedang main</span>
    </div>
    <p className="mt-5 flex items-center gap-2 text-[15px] text-ok">
      <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.5} />
      Terverifikasi petugas pukul <span className="mono">15:47</span>
    </p>
    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sunk">
      <div className="h-full w-1/3 rounded-full bg-accent" />
    </div>
    <div className="mono mt-2 flex justify-between text-[13px] text-ink-3">
      <span>16:00</span>
      <span>17:00</span>
    </div>
  </div>
)

const VISUALS = [VisualProfile, VisualSlots, VisualTicket, VisualCheckIn]

const Heading = () => (
  <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[40px]">
    Empat langkah sampai main
  </h2>
)

/**
 * Pinned chapters: the section holds still while the four steps play through,
 * and a fixed progress pill at the bottom shows which step is on screen
 */
export const StepsChapters: React.FC = () => {
  const [reduce] = useState(prefersReducedMotion)
  const [active, setActive] = useState(0)
  const [pillVisible, setPillVisible] = useState(false)
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const tick = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      if (reduce || !stage.current) return
      const texts = gsap.utils.toArray<HTMLElement>('.chapter-text')
      const visuals = gsap.utils.toArray<HTMLElement>('.chapter-visual')
      gsap.set([...texts.slice(1), ...visuals.slice(1)], { autoAlpha: 0, y: motion.distance.lg })

      const tl = gsap.timeline({ defaults: { duration: 1, ease: motion.ease.inOut } })
      for (let i = 1; i < STEPS.length; i++) {
        tl.addLabel(`s${i}`)
          .to([texts[i - 1], visuals[i - 1]], { autoAlpha: 0, y: -motion.distance.lg }, `s${i}`)
          .to([texts[i], visuals[i]], { autoAlpha: 1, y: 0 }, `s${i}+=0.35`)
      }
      tl.to({}, { duration: 0.6 }) // hold the last step before releasing the pin

      const tickX = tick.current ? gsap.quickSetter(tick.current, 'xPercent') : null

      ScrollTrigger.create({
        trigger: stage.current,
        pin: true,
        start: 'top top',
        end: () => `+=${window.innerHeight * 2.6}`,
        scrub: 0.6,
        animation: tl,
        snap: { snapTo: 'labelsDirectional', duration: { min: 0.2, max: 0.6 }, ease: motion.ease.inOut },
        onToggle: (self) => setPillVisible(self.isActive),
        onUpdate: (self) => {
          const idx = Math.min(STEPS.length - 1, Math.round(self.progress * (STEPS.length - 1)))
          setActive((prev) => (prev === idx ? prev : idx))
          // The tick travels across the pill: 0% at the first label, 300% at the last
          tickX?.(self.progress * (STEPS.length - 1) * 100)
        },
      })
    },
    { scope: root, dependencies: [reduce] },
  )

  if (reduce) {
    return (
      <section className="border-t border-line py-16 md:py-24">
        <div className="wrap">
          <Heading />
          <ol className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
            {STEPS.map((step, i) => {
              const Visual = VISUALS[i]
              return (
                <li key={step.title}>
                  <span className="mono text-sm text-ink-3">0{i + 1}</span>
                  <h3 className="mt-1 text-[20px] font-medium text-ink">{step.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{step.desc}</p>
                  <div className="mt-5">
                    <Visual />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    )
  }

  return (
    <section ref={root} className="border-t border-line" aria-label="Empat langkah sampai main">
      <div ref={stage} className="flex min-h-[100svh] items-center pt-20 pb-32 md:py-24">
        <div className="wrap grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <Heading />
            <ol className="mt-6 flex gap-2" aria-hidden="true">
              {STEPS.map((s, i) => (
                <li
                  key={s.short}
                  className={`h-1 flex-1 rounded-full transition-[background-color] duration-300 ${i <= active ? 'bg-ink' : 'bg-line-strong'}`}
                />
              ))}
            </ol>
            <div className="relative mt-5 min-h-[150px] sm:mt-8 sm:min-h-[168px]">
              {STEPS.map((step, i) => (
                <div
                  key={step.title}
                  className="chapter-text absolute inset-x-0 top-0"
                  aria-hidden={i !== active}
                >
                  <span className="mono text-sm text-ink-3">0{i + 1} / 04</span>
                  <h3 className="mt-2 text-[20px] sm:text-[24px] leading-snug font-medium text-ink">{step.title}</h3>
                  <p className="mt-2 max-w-[440px] text-[17px] leading-relaxed text-ink-2">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative min-h-[300px] sm:min-h-[440px] lg:col-span-7">
            {VISUALS.map((Visual, i) => (
              <div key={i} className="chapter-visual absolute inset-0 flex items-center justify-center" aria-hidden="true">
                {/* Phones get the same views a little smaller so the stage fits one screen */}
                <div className="flex w-full scale-[0.8] justify-center sm:scale-100">
                  <Visual />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fixed progress pill, outside the pinned element so pinning never moves it */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[84px] z-40 flex justify-center transition-[opacity,transform] duration-300 md:bottom-6 ${
          pillVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
        }`}
        aria-hidden="true"
      >
        <div className="relative rounded-full bg-ink p-1.5 text-white shadow-[0_12px_32px_-12px_rgb(17_17_17/0.45)]">
          <div className="relative grid grid-cols-4">
            <span
              ref={tick}
              className="absolute -top-3.5 left-0 flex w-1/4 justify-center"
            >
              <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-accent" />
            </span>
            {STEPS.map((s, i) => (
              <span
                key={s.short}
                className={`rounded-full px-3 py-1.5 text-center text-[13px] font-medium whitespace-nowrap transition-[background-color,color] duration-200 sm:px-4 ${
                  i === active ? 'bg-ground text-ink' : 'text-white/70'
                }`}
              >
                {s.short}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
