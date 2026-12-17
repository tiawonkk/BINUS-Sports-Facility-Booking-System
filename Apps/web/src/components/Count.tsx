import React, { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap, motion, prefersReducedMotion } from '../lib/motion'

/** A number that tweens to its new value instead of jumping */
export const Count: React.FC<{ value: number; suffix?: string; className?: string; decimals?: number }> = ({
  value,
  suffix = '',
  className,
  decimals = 0,
}) => {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(value)

  useGSAP(
    () => {
      const el = ref.current
      if (!el) return
      const from = last.current
      last.current = value
      if (from === value || prefersReducedMotion()) {
        el.textContent = value.toFixed(decimals) + suffix
        return
      }
      const state = { n: from }
      gsap.to(state, {
        n: value,
        duration: motion.duration.slow,
        ease: motion.ease.out,
        onUpdate: () => {
          el.textContent = state.n.toFixed(decimals) + suffix
        },
      })
    },
    { dependencies: [value] },
  )

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ''}`}>
      {value.toFixed(decimals) + suffix}
    </span>
  )
}
