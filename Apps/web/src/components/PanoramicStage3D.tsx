import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { COVERFLOW_SLIDES } from '../data/media'
import type { SportsFacility } from '../types'

interface PanoramicStage3DProps {
  facilities: SportsFacility[]
  onSelectFacility: (facilityId: string) => void
}

export const PanoramicStage3D: React.FC<PanoramicStage3DProps> = ({
  facilities,
  onSelectFacility,
}) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const dragStartX = useRef<number | null>(null)
  const total = COVERFLOW_SLIDES.length
  const activeSlide = COVERFLOW_SLIDES[activeIndex]
  const linkedFacility = facilities.find((f) => f.id === activeSlide.facilityId)

  const prev = () => setActiveIndex((i) => (i - 1 + total) % total)
  const next = () => setActiveIndex((i) => (i + 1) % total)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const getRelativeOffset = (index: number) => {
    let diff = index - activeIndex
    if (diff > total / 2) diff -= total
    if (diff < -total / 2) diff += total
    return diff
  }

  return (
    <section
      id="arena-3d"
      className="relative w-full overflow-hidden bg-[#0E1015] py-20 text-white sm:py-28"
    >
      {/* Dynamic Ambient Lighting Matching Active Photo Accent */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 65% 50% at 50% 42%, ${activeSlide.accent}24 0%, rgba(14, 16, 21, 0) 70%)`,
        }}
      />
      <div className="bg-film-grain pointer-events-none absolute inset-0 opacity-70" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-white/75 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#D4FF3F]" />
            <span>3D Panoramic Arena Gallery · Geser atau Klik Foto</span>
          </div>
          <h2 className="mt-5 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Eksplorasi Visual{' '}
            <span className="font-serif-display font-normal italic text-[#D4FF3F]">
              GOR BINUS @Malang
            </span>
          </h2>
          <p className="mt-3 max-w-xl text-sm text-white/65 sm:text-base">
            Bukan daftar teks yang kaku — pilih atmosfer lapangan favoritmu lewat galeri panorama 3D
            interaktif, lalu langsung kunci slot jam mainnya.
          </p>
        </div>

        {/* True 3D Curved Cylindrical / Coverflow Carousel (Oli Studio + Aeline inspired) */}
        <div
          className="stage-perspective relative mx-auto mt-12 h-[370px] w-full select-none sm:h-[430px]"
          onPointerDown={(e) => {
            dragStartX.current = e.clientX
          }}
          onPointerUp={(e) => {
            if (dragStartX.current === null) return
            const delta = e.clientX - dragStartX.current
            if (delta > 45) prev()
            else if (delta < -45) next()
            dragStartX.current = null
          }}
        >
          <div className="preserve-3d relative flex h-full w-full items-center justify-center">
            {COVERFLOW_SLIDES.map((slide, idx) => {
              const offset = getRelativeOffset(idx)
              const abs = Math.abs(offset)
              const isVisible = abs <= 3
              if (!isVisible) return null

              const translateX = offset * 245
              const translateZ = -abs * 125
              const rotateY = offset * -24
              const scale = offset === 0 ? 1.04 : Math.max(0.76, 1 - abs * 0.11)
              const opacity = offset === 0 ? 1 : Math.max(0.28, 1 - abs * 0.28)

              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => {
                    if (offset === 0) {
                      onSelectFacility(slide.facilityId)
                    } else {
                      setActiveIndex(idx)
                    }
                  }}
                  aria-label={`Pilih ${slide.title}`}
                  className="group absolute h-[320px] w-[240px] cursor-pointer overflow-hidden rounded-[26px] border text-left transition-all duration-500 ease-out focus-visible:outline-2 focus-visible:outline-[#D4FF3F] sm:h-[380px] sm:w-[300px]"
                  style={{
                    transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: 20 - abs,
                    borderColor:
                      offset === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)',
                    boxShadow:
                      offset === 0
                        ? `0 32px 70px -15px rgba(0,0,0,0.85), 0 0 0 1px ${slide.accent}55`
                        : '0 20px 40px -15px rgba(0,0,0,0.6)',
                  }}
                >
                  <img
                    src={slide.photo}
                    alt={slide.title}
                    draggable={false}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  {/* Gradient scrim for crisp legibility */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/25 to-transparent" />

                  <div className="absolute top-3.5 left-3.5">
                    <span
                      className="rounded-full px-3 py-1 text-[10px] font-extrabold tracking-[0.12em] text-[#111318] uppercase shadow-md"
                      style={{ backgroundColor: offset === 0 ? '#D4FF3F' : 'rgba(255,255,255,0.88)' }}
                    >
                      {slide.tag}
                    </span>
                  </div>

                  <div className="absolute inset-x-4 bottom-4">
                    <p className="font-mono-code text-[11px] font-medium text-white/75">
                      {slide.meta}
                    </p>
                    <h3 className="mt-1 text-lg leading-tight font-extrabold text-white sm:text-xl">
                      {slide.title}
                    </h3>
                    {offset === 0 && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/80">
                        {slide.subtitle}
                      </p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Active Slide Editorial Footer & Tactile Controls */}
        <div className="mx-auto mt-6 flex max-w-3xl flex-col items-center justify-between gap-5 border-t border-white/10 pt-6 sm:flex-row">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prev}
              aria-label="Foto sebelumnya"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/8 text-white transition hover:bg-white hover:text-[#111318]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Foto berikutnya"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/8 text-white transition hover:bg-white hover:text-[#111318]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="ml-2 text-left">
              <div className="font-mono-code text-xs text-white/55">
                {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </div>
              <div className="text-sm font-bold text-white">
                {linkedFacility?.name ?? activeSlide.title}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectFacility(activeSlide.facilityId)}
            className="group inline-flex items-center gap-2.5 rounded-full bg-[#D4FF3F] px-6 py-3 text-sm font-extrabold text-[#111318] transition hover:scale-[1.03] hover:bg-[#c8f72c]"
          >
            <span>Lihat Jadwal {linkedFacility?.short_name ?? 'Lapangan'}</span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  )
}
