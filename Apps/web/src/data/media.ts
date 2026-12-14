import type { MultipurposeCourt, SportMode, SportModeMeta } from '../types'

// All 14 URLs verified HTTP 200 OK (image/jpeg)
export const MEDIA = {
  skyClouds:
    'https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1920&q=85',
  arenaWide:
    'https://images.unsplash.com/photo-1518604666860-9ed391f76460?auto=format&fit=crop&w=1600&q=85',
  campusHuddle:
    'https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=1400&q=85',
  courtShoes:
    'https://images.unsplash.com/photo-1577471488278-16eec37ffcc2?auto=format&fit=crop&w=1400&q=85',
  basketball1:
    'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1400&q=85',
  basketball2:
    'https://images.unsplash.com/photo-1504450758481-7338eba7524a?auto=format&fit=crop&w=1400&q=85',
  basketball3:
    'https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=1400&q=85',
  futsal1:
    'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=1400&q=85',
  futsal2:
    'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=1400&q=85',
  futsal3:
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1400&q=85',
  volleyball1:
    'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=1400&q=85',
  volleyball2:
    'https://images.unsplash.com/photo-1592656094267-764a45160876?auto=format&fit=crop&w=1400&q=85',
  badminton1:
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1400&q=85',
  badminton2:
    'https://images.unsplash.com/photo-1613918431703-aa50889e3be9?auto=format&fit=crop&w=1400&q=85',
} as const

export const DEFAULT_COURT: MultipurposeCourt = {
  id: 'gor-serbaguna',
  name: 'Lapangan Serbaguna GOR BINUS @Malang',
  location: 'Gedung Olahraga Serbaguna · Kampus BINUS @Malang',
  status: 'active',
  maintenance_note: null,
  open_hour: 6,
  close_hour: 19,
}

export const SPORT_MODES: SportModeMeta[] = [
  {
    id: 'basketball',
    label: 'Mode Basket',
    shortLabel: 'Basket',
    equipment: 'Ring kaca tempered standar FIBA · Garis full court',
    capacity: '10 Pemain · 5v5',
    tagline: 'Setup lapangan penuh untuk scrimmage, latihan UKM, dan pertandingan persahabatan.',
    accentHex: '#EA580C',
    photo: MEDIA.basketball1,
    gallery: [MEDIA.basketball1, MEDIA.basketball2, MEDIA.basketball3],
  },
  {
    id: 'futsal',
    label: 'Mode Futsal',
    shortLabel: 'Futsal',
    equipment: 'Gawang futsal standar · Permukaan indoor anti-slip',
    capacity: '10 Pemain · 5v5',
    tagline: 'Lantai serbaguna dengan traksi stabil dan pencahayaan merata bebas silau.',
    accentHex: '#16A34A',
    photo: MEDIA.futsal1,
    gallery: [MEDIA.futsal1, MEDIA.futsal2, MEDIA.futsal3],
  },
  {
    id: 'volleyball',
    label: 'Mode Voli',
    shortLabel: 'Voli',
    equipment: 'Tiang & net tension adjustable · Plafon tinggi 12m',
    capacity: '12 Pemain · 6v6',
    tagline: 'Ruang vertikal lega untuk latihan serve, block, dan spike kompetitif.',
    accentHex: '#0284C7',
    photo: MEDIA.volleyball1,
    gallery: [MEDIA.volleyball1, MEDIA.volleyball2, MEDIA.campusHuddle],
  },
  {
    id: 'badminton',
    label: 'Mode Bulu Tangkis',
    shortLabel: 'Bulu Tangkis',
    equipment: 'Net BWF-spec · Sirkulasi udara indoor terkendali',
    capacity: '4 Pemain · Tunggal atau Ganda',
    tagline: 'Tata ruang bebas hembusan angin langsung untuk akurasi shuttlecock optimal.',
    accentHex: '#65A30D',
    photo: MEDIA.badminton1,
    gallery: [MEDIA.badminton1, MEDIA.badminton2, MEDIA.courtShoes],
  },
]

export function getSportModeMeta(mode: SportMode): SportModeMeta {
  return SPORT_MODES.find((m) => m.id === mode) ?? SPORT_MODES[0]
}

export interface GallerySlide {
  id: string
  mode: SportMode
  title: string
  subtitle: string
  tag: string
  photo: string
  accent: string
}

export const ARENA_GALLERY_SLIDES: GallerySlide[] = [
  {
    id: 'g-1',
    mode: 'basketball',
    title: 'Setup Mode Basket 5v5',
    subtitle: 'Ring kaca tempered dan garis resmi dalam 1 ruang serbaguna.',
    tag: 'MODE 01 · BASKET',
    photo: MEDIA.basketball1,
    accent: '#EA580C',
  },
  {
    id: 'g-2',
    mode: 'futsal',
    title: 'Setup Mode Futsal Indoor',
    subtitle: 'Gawang baja ringan dan garis lapangan futsal siap pakai.',
    tag: 'MODE 02 · FUTSAL',
    photo: MEDIA.futsal1,
    accent: '#16A34A',
  },
  {
    id: 'g-3',
    mode: 'volleyball',
    title: 'Setup Mode Voli 6v6',
    subtitle: 'Net tension presisi dengan tinggi plafon 12 meter.',
    tag: 'MODE 03 · VOLI',
    photo: MEDIA.volleyball1,
    accent: '#0284C7',
  },
  {
    id: 'g-4',
    mode: 'badminton',
    title: 'Setup Mode Bulu Tangkis',
    subtitle: 'Pencahayaan anti-silau dan bebas angin samping.',
    tag: 'MODE 04 · BADMINTON',
    photo: MEDIA.badminton1,
    accent: '#84CC16',
  },
  {
    id: 'g-5',
    mode: 'basketball',
    title: 'Fasilitas Pendukung GOR',
    subtitle: 'Area pemanasan, papan skor, dan check-in QR petugas lapangan.',
    tag: 'FASILITAS · GOR',
    photo: MEDIA.arenaWide,
    accent: '#0EA5E9',
  },
  {
    id: 'g-6',
    mode: 'futsal',
    title: 'Sesi Sore 15:00–19:00 WIB',
    subtitle: 'Satu slot = satu lapangan penuh tanpa bentrok antar cabang.',
    tag: 'ANTI DOUBLE-BOOKING',
    photo: MEDIA.futsal3,
    accent: '#10B981',
  },
]
