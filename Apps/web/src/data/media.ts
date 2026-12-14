import type { SportsFacility, UserAccount } from '../types'

// All 14 URLs verified HTTP 200 OK (image/jpeg) from Unsplash CDN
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

export interface CoverflowSlide {
  id: string
  facilityId: string
  title: string
  subtitle: string
  tag: string
  photo: string
  accent: string
  meta: string
}

export const COVERFLOW_SLIDES: CoverflowSlide[] = [
  {
    id: 'slide-basket-1',
    facilityId: 'gor-basketball',
    title: 'Lapangan Basket Utama',
    subtitle: 'Hardwood maple-grade · Ring kaca tempered standar FIBA',
    tag: 'ZONA A · BASKET',
    photo: MEDIA.basketball1,
    accent: '#FF6B2B',
    meta: '5v5 Full Court · 13 Slot/Hari',
  },
  {
    id: 'slide-futsal-1',
    facilityId: 'gor-futsal',
    title: 'Lapangan Futsal Indoor',
    subtitle: 'Interlock vinyl anti-slip · Lampu LED 800 lux bebas silau',
    tag: 'ZONA B · FUTSAL',
    photo: MEDIA.futsal1,
    accent: '#22C55E',
    meta: '5v5 Indoor · Gawang Standar',
  },
  {
    id: 'slide-volley-1',
    facilityId: 'gor-volleyball',
    title: 'Lapangan Voli Standar',
    subtitle: 'Net tension pro · Ruang lompat vertikal tinggi 12m',
    tag: 'ZONA C · VOLI',
    photo: MEDIA.volleyball1,
    accent: '#38BDF8',
    meta: '6v6 Official · Net Adjustable',
  },
  {
    id: 'slide-badminton-1',
    facilityId: 'gor-badminton',
    title: 'Lapangan Bulu Tangkis',
    subtitle: 'Karpet PVC BWF-spec · Sirkulasi udara bebas angin samping',
    tag: 'ZONA D · BADMINTON',
    photo: MEDIA.badminton1,
    accent: '#D4FF3F',
    meta: 'Singles / Doubles · 4 Line',
  },
  {
    id: 'slide-arena-action',
    facilityId: 'gor-basketball',
    title: 'Atmosfer Pertandingan Kampus',
    subtitle: 'Sparring UKM, fun match lintas jurusan, dan turnamen BINUSIAN',
    tag: 'KOMUNITAS · LIVE',
    photo: MEDIA.basketball2,
    accent: '#F59E0B',
    meta: 'Gratis 100% Civitas BINUS',
  },
  {
    id: 'slide-futsal-action',
    facilityId: 'gor-futsal',
    title: 'Sesi Sore & Golden Hour',
    subtitle: 'Jam favorit 15:00–19:00 WIB dengan penguncian anti double-booking',
    tag: 'PRIME TIME · WIB',
    photo: MEDIA.futsal3,
    accent: '#10B981',
    meta: '06:00 – 19:00 WIB Setiap Hari',
  },
  {
    id: 'slide-huddle',
    facilityId: 'gor-volleyball',
    title: 'Cari Teman Sparring',
    subtitle: 'Aktifkan mode Open Sparring saat booking agar audiens bisa bergabung',
    tag: 'INTERAKTIF · SPARRING',
    photo: MEDIA.campusHuddle,
    accent: '#60A5FA',
    meta: 'Realtime Court Pulse',
  },
]

export const DEMO_USERS: UserAccount[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    identifier: '2702248190',
    email: 'christian.immanuel@binus.ac.id',
    full_name: 'Christian Immanuel',
    role: 'student',
    status: 'active',
    avatar_tint: '#0EA5E9',
    department: 'Computer Science · BINUS @Malang',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    identifier: 'D5192',
    email: 'hendra.wijaya@binus.ac.id',
    full_name: 'Dr. Hendra Wijaya',
    role: 'lecturer',
    status: 'active',
    avatar_tint: '#10B981',
    department: 'Faculty Member · School of Computer Science',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    identifier: 'S1048',
    email: 'rina.kusuma@binus.ac.id',
    full_name: 'Rina Kusuma',
    role: 'staff',
    status: 'active',
    avatar_tint: '#F59E0B',
    department: 'Student Affairs & Campus Operations',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    identifier: 'ADM-01',
    email: 'gor.admin@binus.ac.id',
    full_name: 'Admin GOR BINUS',
    role: 'admin',
    status: 'active',
    avatar_tint: '#EF4444',
    department: 'Sports Facility Administrator',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    identifier: 'MGR-01',
    email: 'facility.mgr@binus.ac.id',
    full_name: 'Facility Manager',
    role: 'facility_manager',
    status: 'active',
    avatar_tint: '#6366F1',
    department: 'Campus Infrastructure & Utilization',
  },
]

export const DEFAULT_FACILITIES: SportsFacility[] = [
  {
    id: 'gor-basketball',
    name: 'Lapangan Basket Utama',
    short_name: 'Basket',
    sport_type: 'basketball',
    location: 'GOR Serbaguna BINUS @Malang · Zona A',
    status: 'active',
    maintenance_note: null,
    open_hour: 6,
    close_hour: 19,
    surface: 'Hardwood Maple-Grade',
    capacity: '10 Pemain (5v5)',
    tagline: 'Ring kaca tempered, garis FIBA, pantulan presisi untuk scrimmage & UKM.',
    accent_hex: '#FF6B2B',
    hero_photo: MEDIA.basketball1,
    gallery_photos: [MEDIA.basketball1, MEDIA.basketball2, MEDIA.basketball3, MEDIA.courtShoes],
  },
  {
    id: 'gor-futsal',
    name: 'Lapangan Futsal Indoor',
    short_name: 'Futsal',
    sport_type: 'futsal',
    location: 'GOR Serbaguna BINUS @Malang · Zona B',
    status: 'active',
    maintenance_note: null,
    open_hour: 6,
    close_hour: 19,
    surface: 'Interlock Vinyl Pro',
    capacity: '10 Pemain (5v5)',
    tagline: 'Lantai interlock empuk ramah lutut, gawang jaring baja, dan pencahayaan merata.',
    accent_hex: '#16A34A',
    hero_photo: MEDIA.futsal1,
    gallery_photos: [MEDIA.futsal1, MEDIA.futsal2, MEDIA.futsal3, MEDIA.arenaWide],
  },
  {
    id: 'gor-volleyball',
    name: 'Lapangan Voli Standar',
    short_name: 'Voli',
    sport_type: 'volleyball',
    location: 'GOR Serbaguna BINUS @Malang · Zona C',
    status: 'active',
    maintenance_note: null,
    open_hour: 6,
    close_hour: 19,
    surface: 'Synthetic Shock-Absorb',
    capacity: '12 Pemain (6v6)',
    tagline: 'Plafon tinggi 12m bebas halangan untuk serve & spike kompetitif.',
    accent_hex: '#0284C7',
    hero_photo: MEDIA.volleyball1,
    gallery_photos: [MEDIA.volleyball1, MEDIA.volleyball2, MEDIA.campusHuddle, MEDIA.arenaWide],
  },
  {
    id: 'gor-badminton',
    name: 'Lapangan Bulu Tangkis',
    short_name: 'Bulu Tangkis',
    sport_type: 'badminton',
    location: 'GOR Serbaguna BINUS @Malang · Zona D',
    status: 'active',
    maintenance_note: null,
    open_hour: 6,
    close_hour: 19,
    surface: 'PVC Cushion Mat (BWF Spec)',
    capacity: '4 Pemain (2v2)',
    tagline: 'Karpet grip maksimal dengan ventilasi terarah tanpa hembusan angin ke shuttlecock.',
    accent_hex: '#65A30D',
    hero_photo: MEDIA.badminton1,
    gallery_photos: [MEDIA.badminton1, MEDIA.badminton2, MEDIA.courtShoes, MEDIA.arenaWide],
  },
]

export const ROLE_LABELS: Record<string, string> = {
  student: 'Mahasiswa',
  lecturer: 'Dosen',
  staff: 'Staf Kampus',
  admin: 'Admin GOR',
  facility_manager: 'Facility Manager',
}
