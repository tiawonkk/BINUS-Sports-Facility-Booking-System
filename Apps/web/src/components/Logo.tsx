import React, { useId } from 'react'

const BASKETBALL_SEAMS =
  'M70.7 156.8 A195.2 195.2 0 0 1 246.8 106.3 M138.7 16.5 A195.2 195.2 0 0 1 189.2 192.7 M246.4 127.4 A47.6 47.6 0 0 1 221.8 41.5'

const VARSITY_B_OUTER =
  'M48.3 66 L146.3 66 L166.3 86 L160.6 118 L140.6 138 L164.6 162 L157.2 204 L133.2 228 L19.7 228 L24.3 202 L38.3 202 L57.7 92 L43.7 92 Z'

const VARSITY_B_FULL = `${VARSITY_B_OUTER} M93.3 94 L121.3 94 L131.3 104 L128.9 118 L118.9 128 L87.4 128 Z M82.4 156 L116.4 156 L128.4 168 L125.2 186 L113.2 198 L75 198 Z`

export interface CourtMarkProps {
  className?: string
  /** Use 'inverted' on dark Court Green (bg-ink) surfaces */
  variant?: 'default' | 'inverted'
}

/** BeeSports @Malang signature mark (Tip-Off Varsity): forward-slanted B overlapping a tilted basketball */
export const CourtMark: React.FC<CourtMarkProps> = ({
  className = 'h-9 w-9',
  variant = 'default',
}) => {
  const rawId = useId()
  const maskId = `beesports-ball-mask-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const isInverted = variant === 'inverted'

  return (
    <svg viewBox="0 0 256 256" aria-hidden="true" className={className}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256">
          <circle cx="152" cy="108" r="82" fill="white" />
          <path
            d={BASKETBALL_SEAMS}
            fill="none"
            stroke="black"
            strokeWidth={isInverted ? 12.5 : 11.5}
            strokeLinecap="round"
          />
          <path
            d={VARSITY_B_OUTER}
            fill="black"
            stroke="black"
            strokeWidth={isInverted ? 21 : 20}
            strokeLinejoin="miter"
            strokeMiterlimit={3}
          />
        </mask>
      </defs>
      <circle cx="152" cy="108" r="82" className="fill-accent" mask={`url(#${maskId})`} />
      <path
        d={VARSITY_B_FULL}
        fillRule="evenodd"
        className={isInverted ? 'fill-ground' : 'fill-ink'}
      />
    </svg>
  )
}

export const Logo: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2.5 rounded-lg text-left"
    aria-label="BeeSports @Malang, ke beranda"
  >
    <CourtMark className="h-9 w-9 shrink-0" />
    <span className="text-[17px] leading-none font-semibold tracking-[-0.01em] text-ink">
      BeeSports <span className="font-normal text-ink-3">@Malang</span>
    </span>
  </button>
)
