import React, { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { prefersReducedMotion } from '../../lib/motion'

const PHRASES = [
  'Cari jam kosong untuk futsal besok',
  'Basket 5v5 jam 16:00 hari Jumat',
  'Voli sore ini, 12 pemain',
  'Bulu tangkis ganda jam 07:00',
]

const TYPE_MS = 45
const ERASE_MS = 22
const HOLD_MS = 1600

/**
 * Floating prompt over the hero photos. It types example searches in a loop,
 * pauses while hovered, focused or off screen, and jumps to the slot board on click
 */
export const TypingPill: React.FC<{ onActivate: () => void }> = ({ onActivate }) => {
  const [text, setText] = useState(() => (prefersReducedMotion() ? PHRASES[0] : ''))
  const paused = useRef(false)
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    let phrase = 0
    let chars = 0
    let erasing = false
    let timer = 0

    const step = () => {
      if (paused.current) {
        timer = window.setTimeout(step, 200)
        return
      }
      const full = PHRASES[phrase]
      if (!erasing) {
        chars += 1
        setText(full.slice(0, chars))
        if (chars >= full.length) {
          erasing = true
          timer = window.setTimeout(step, HOLD_MS)
          return
        }
        timer = window.setTimeout(step, TYPE_MS)
      } else {
        chars -= 1
        setText(full.slice(0, chars))
        if (chars <= 0) {
          erasing = false
          phrase = (phrase + 1) % PHRASES.length
        }
        timer = window.setTimeout(step, ERASE_MS)
      }
    }
    timer = window.setTimeout(step, 700)

    const io = new IntersectionObserver(([entry]) => {
      paused.current = !entry.isIntersecting
    })
    if (ref.current) io.observe(ref.current)

    return () => {
      window.clearTimeout(timer)
      io.disconnect()
    }
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      onClick={onActivate}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      aria-label="Lihat jam kosong"
      className="flex h-14 w-[min(520px,calc(100vw-40px))] items-center gap-3 rounded-full border border-line bg-surface/95 pr-2 pl-5 text-left shadow-[0_12px_32px_-12px_rgb(18_48_42/0.25)] backdrop-blur-md transition-[border-color] duration-150 hover:border-line-strong"
    >
      <Search className="h-[18px] w-[18px] shrink-0 text-ink-3" strokeWidth={1.5} />
      <span className="min-w-0 flex-1 truncate text-[15px] text-ink" aria-hidden="true">
        {text}
        <span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-accent motion-reduce:hidden" />
      </span>
      <span className="btn btn-primary btn-sm pointer-events-none">Cek jadwal</span>
    </button>
  )
}
