import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/** One motion scale for the whole site. Components read these, never raw numbers */
export const motion = {
  duration: { fast: 0.18, normal: 0.35, slow: 0.6, crawl: 0.9 },
  ease: { out: 'power3.out', inOut: 'power2.inOut', none: 'none' },
  distance: { sm: 8, md: 16, lg: 24, xl: 48 },
  stagger: 0.08,
} as const

gsap.defaults({ duration: motion.duration.normal, ease: motion.ease.out })

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

let lenis: Lenis | null = null

/** Smooth scrolling (Lenis) driven by GSAP's ticker so ScrollTrigger stays in sync. Skipped for reduced motion */
export function startSmoothScroll(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion() || lenis) return () => {}
  lenis = new Lenis({ duration: 1.1, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  // Layout settles once photos load; recompute trigger positions then
  const refresh = () => ScrollTrigger.refresh()
  window.addEventListener('load', refresh)
  return () => {
    window.removeEventListener('load', refresh)
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

/** Scroll to a position or element, smoothly when Lenis runs, natively otherwise */
export function scrollToTarget(target: number | HTMLElement, opts: { immediate?: boolean; offset?: number } = {}) {
  if (lenis) {
    lenis.scrollTo(target, { immediate: opts.immediate, offset: opts.offset ?? 0 })
    return
  }
  const top =
    typeof target === 'number'
      ? target
      : target.getBoundingClientRect().top + window.scrollY + (opts.offset ?? 0)
  window.scrollTo({ top, behavior: opts.immediate ? 'auto' : 'smooth' })
}

export { gsap, ScrollTrigger }
