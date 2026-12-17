import type { MultipurposeCourt, SportMode, SportModeMeta } from '../types'

// Unsplash stand-ins until real photos of the GOR are available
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
  name: 'BeeSports @Malang',
  location: 'Gedung Olahraga Serbaguna · Kampus BINUS @Malang',
  status: 'active',
  maintenance_note: null,
  open_hour: 6,
  close_hour: 19,
}

export const SPORT_MODES: SportModeMeta[] = [
  {
    id: 'basketball',
    label: 'Basket',
    shortLabel: 'Basket',
    equipment: 'Ring kaca tempered standar FIBA, garis full court',
    capacity: '5v5 · 10 pemain',
    photo: MEDIA.basketball1,
  },
  {
    id: 'futsal',
    label: 'Futsal',
    shortLabel: 'Futsal',
    equipment: 'Gawang futsal standar, lantai indoor anti-slip',
    capacity: '5v5 · 10 pemain',
    photo: MEDIA.futsal1,
  },
  {
    id: 'volleyball',
    label: 'Voli',
    shortLabel: 'Voli',
    equipment: 'Tiang dan net dengan tegangan yang bisa diatur, plafon 12 m',
    capacity: '6v6 · 12 pemain',
    photo: MEDIA.volleyball1,
  },
  {
    id: 'badminton',
    label: 'Bulu tangkis',
    shortLabel: 'Bulu tangkis',
    equipment: 'Net standar BWF, sirkulasi udara indoor terkendali',
    capacity: 'Tunggal atau ganda · 4 pemain',
    photo: MEDIA.badminton1,
  },
]

export function getSportModeMeta(mode: SportMode): SportModeMeta {
  return SPORT_MODES.find((m) => m.id === mode) ?? SPORT_MODES[0]
}
