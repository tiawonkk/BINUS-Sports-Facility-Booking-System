# PRD & Design Blueprint — Sistem Reservasi Fasilitas Olahraga BINUS @Malang

> [!IMPORTANT]
> Dokumen ini menyatukan **PRD (pm-sprint-driver)**, **IPO & Skema Database (sinkron dengan Task 1–4)**, dan **FigCraft Design System Spec (anti-slop UI)** sebagai kontrak tunggal sebelum masuk ke tahap desain visual/Figma dan implementasi kode.

---

## 0. Urutan Eksekusi yang Disarankan (Mana yang Dimulai Dulu?)

```mermaid
flowchart LR
    F1["Fase 1: PRD, IPO, DB & Design Tokens (SEKARANG)"] --> F2["Fase 2: FigCraft UI Design (Figma / Visual Spec)"]
    F2 --> F3["Fase 3: Sprint 1 MVP (Auth + Schedule + Booking)"]
    F3 --> F4["Fase 4: Sprint 2 Admin & Reports (5 Aktor Lengkap)"]
    F4 --> F5["Fase 5: QA, Anti-Slop Audit & Demo iOS/Android/Web"]
```

**Kenapa harus PRD + Database dulu, baru Design, baru Ngoding?**
1. **PRD & Database (Fase 1)** mengunci **aturan bisnis, 5 aktor, dan struktur data** sehingga desain UI nanti tidak cuma cantik, tapi menampung semua state nyata (`Available`, `Booked`, `My Booking`, `Maintenance`, `Cancelled`, `Empty`, `Error`).
2. **FigCraft UI Design (Fase 2)** memvalidasi estetika, hierarki informasi, dan alur tap di layar mobile sebelum 1 baris kode Flutter ditulis (murah direvisi di desain, mahal direvisi di kode).
3. **Implementasi Vertical Slice (Fase 3–4)** mengeksekusi backend + Flutter secara paralel per alur kerja pengguna.

---

## 1. Tujuan, Masalah, & Batasan Ruang Lingkup

### 1.1 Latar Belakang Masalah
Gedung Olahraga dan Serbaguna BINUS @Malang memiliki 4 jenis fasilitas utama (**Lapangan Basket, Lapangan Futsal, Lapangan Voli, Lapangan Bulu Tangkis**) yang beroperasi setiap hari pukul **06:00–19:00 WIB**. Saat ini proses reservasi masih memakai formulir kertas dan pesan instan, yang menyebabkan:
- **Double booking** dan konflik jadwal antar pengguna.
- **Tidak ada visibilitas ketersediaan slot secara real-time** (mahasiswa harus bertanya manual ke admin).
- **Rekapitulasi laporan harian/bulanan lambat** dan rawan kesalahan pencatatan bagi Admin dan Facility Manager.

### 1.2 Sprint / Product Objective (Terukur)
Meluncurkan aplikasi lintas platform (**Android, iOS, & Web Admin**) untuk reservasi fasilitas olahraga BINUS @Malang yang menurunkan kasus *double booking* menjadi **0%** melalui penguncian atomik di database, memangkas waktu pemesanan slot menjadi **≤ 30 detik (≤ 4 tap)**, dan menghasilkan laporan utilisasi harian/bulanan secara instan (**< 2 detik**).

### 1.3 Explicit Out-of-Scope (Non-Goals untuk MVP P0)
- Integrasi payment gateway / transaksi pembayaran berbayar (fasilitas kampus gratis bagi civitas terdaftar).
- Integrasi SSO BINUS produksi nyata (MVP memakai autentikasi email BINUS / NIM / NIP + password hash terenkripsi yang siap disambungkan ke SSO/OIDC).
- Push notification native FCM/APNs kompleks dan sistem penalti denda otomatis (masuk kategori **P1 / Fast-Follow**).
- Integrasi CCTV / Computer Vision deteksi okupansi lapangan (roadmap R&D fase berikutnya).

---

## 2. Stakeholder & Matriks Hak Akses (Sinkron Task 3 & 4)

| Aktor (Role) | Identifier Login | Hak Akses Utama | Platform Utama |
| :--- | :--- | :--- | :--- |
| **Student (Mahasiswa)** | Email BINUS / NIM | Login, lihat jadwal & ketersediaan, buat reservasi (maks 1 slot di jam sama), batalkan sebelum jam main, lihat riwayat booking & E-Receipt | Mobile App (Android & iOS) |
| **Lecturer (Dosen)** | Email BINUS / NIP | Sama dengan Student | Mobile App (Android & iOS) |
| **Staff (Staf)** | Email BINUS / NIP | Sama dengan Student | Mobile App (Android & iOS) |
| **Sports Facility Administrator** | Email Admin / NIP | Kelola data lapangan (tambah/edit/maintenance/nonaktif), atur jadwal operasional & penutupan pemeliharaan, pantau semua booking, generate laporan | Web Admin / Tablet / Mobile |
| **Facility Manager** | Email Manager / NIP | Akses *read-only* dashboard utilisasi fasilitas, generate & export laporan harian/bulanan | Web Admin / Mobile |

---

## 3. Spesifikasi Input – Process – Output (IPO Lengkap)

Mencakup **7 fungsi inti** dari dokumen analisis awal + **2 fungsi tambahan** dari Task 4 (`ViewFacilitySchedule`, `ViewBookingHistory`):

| No | Nama Fungsi | Input | Process | Output |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `UserLogin()` | `identifier` (Email/NIM/NIP), `password` | Validasi input tidak kosong → cocokkan akun & hash password (Argon2/Bcrypt) → cek `status == Active` → identifikasi `role` → terbitkan JWT/Session token | Status auth, Access/Refresh Token, Profil & `role`, rute dashboard |
| 2 | `ViewFacilitySchedule()` | `date` (default hari ini), opsional `facility_type` | Ambil seluruh lapangan aktif/maintenance → gabungkan jadwal operasional (`06:00–19:00`, 13 slot per jam) dengan booking aktif & maintenance override pada tanggal tersebut | Daftar seluruh lapangan + ringkasan jumlah slot kosong & grid jadwal harian |
| 3 | `CheckCourtAvailability()` | `facility_id`, `date` | Validasi status lapangan (`Active` vs `Maintenance`/`Inactive`) → generate slot 1 jam (`06:00–07:00` s.d. `18:00–19:00`) → tandai tiap slot (`Available`, `Booked`, `MyBooking`, `Maintenance`, `Past`) | Array 13 slot waktu dengan status real-time per lapangan |
| 4 | `CreateReservation()` | `user_id`, `facility_id`, `date`, `time_slot` | Validasi role berhak booking → validasi slot dalam `06:00–19:00` & belum lewat → buka **DB Transaction** → cek lapangan aktif & tidak maintenance → insert ke `bookings` (dijaga 2 *Partial Unique Index* anti *double booking* & batas 1 slot/user/jam) → generate `booking_code` & E-Receipt → broadcast perubahan slot | `booking_id`, `booking_code` (mis. `BNS-20261209-001`), E-Receipt, status slot menjadi `Booked` |
| 5 | `CancelReservation()` | `booking_id`, `user_id`, `cancel_timestamp` | Verifikasi kepemilikan `booking_id` (atau hak Admin) → pastikan `status == Active` → pastikan `cancel_timestamp < start_time` → ubah status menjadi `Cancelled` dalam transaksi → slot otomatis kembali `Available` | Konfirmasi pembatalan, status `Cancelled`, status slot kembali `Available` |
| 6 | `ViewBookingHistory()` | `user_id`, opsional filter (`Active`/`Cancelled`/`Completed`) | Ambil daftar booking milik user diurutkan dari tanggal & jam terbaru | Daftar riwayat booking lengkap dengan kode booking, lokasi lapangan, waktu, dan status |
| 7 | `UpdateCourtAvailability()` | `facility_id`, `date`, `time_slot`, `new_status` | Dipicu otomatis secara atomik bersama transaksi `CreateReservation` / `CancelReservation` / `ManageFacilitiesAndSchedule` dan mem-push pembaruan ke klien | Status slot terbaru tersinkronisasi di seluruh klien |
| 8 | `ManageFacilitiesAndSchedule()` | `admin_id`, `facility_payload` (Nama, Tipe, Status), `schedule_override` (jam/maintenance) | Verifikasi role `Administrator` → tambah/edit/ubah status lapangan (`Active`/`Maintenance`/`Inactive`) → atur jam operasional atau blokir tanggal maintenance → simpan dalam transaksi | Data fasilitas & jadwal operasional terbaru |
| 9 | `GenerateReservationReport()` | `actor_id` (Admin / Facility Manager), `report_type` (`Daily`/`Monthly`), `period` (`YYYY-MM-DD` / `YYYY-MM`) | Verifikasi role `Administrator` atau `Facility Manager` → agregasi data `bookings` sesuai periode (total booking, tingkat utilisasi %, pembatalan, jam tersibuk, rincian per lapangan) → susun rekap & file ekspor | Laporan ringkasan visual + tabel + ekspor CSV/PDF |

---

## 4. Prioritized Backlog & Execution Tickets (pm-sprint-driver)

### 4.1 Backlog & Estimasi Kapasitas

| ID | Priority | Vertical Slice / Story | Est | Dependencies | Owner Role |
| :--- | :-: | :--- | :-: | :--- | :--- |
| **US-01** | **P0** | Autentikasi Multi-Role & Routing Dashboard (5 Aktor) | 1.5 hari | DB Schema `users` | Fullstack |
| **US-02** | **P0** | Jelajah Lapangan & Cek Ketersediaan Slot Real-Time (06:00–19:00) | 2 hari | US-01, `sports_facilities` | Fullstack |
| **US-03** | **P0** | Pemesanan Slot Atomik Anti-Double-Booking & E-Receipt | 2 hari | US-02, Partial Unique Index | Fullstack |
| **US-04** | **P0** | Riwayat Booking & Pembatalan Sebelum Jam Bermain | 1.5 hari | US-03 | Fullstack |
| **US-05** | **P0** | Admin Panel: Kelola Lapangan, Jam Operasional & Maintenance | 2 hari | US-01, US-02 | Fullstack |
| **US-06** | **P0** | Laporan Reservasi Harian & Bulanan (Admin & Facility Manager) | 1.5 hari | US-03, US-05 | Fullstack |
| **US-07** | **P1** | QR Check-in di GOR & Auto-Expire (`Grace Period` 15 menit) | 1.5 hari | US-03 | Fullstack |
| **US-08** | **P1** | Ekspor Laporan ke PDF/CSV & Pengingat Jadwal | 1 hari | US-06 | Fullstack |

### 4.2 Execution Tickets (P0 — Deterministic Given/When/Then)

#### US-01 — Autentikasi Multi-Role (5 Aktor)
- **User Story:** *As a registered BINUS user (Student/Lecturer/Staff/Admin/Facility Manager), I want to log in with my campus email/NIM/NIP and password, so that I land directly on the dashboard matching my authorized role.*
- **Acceptance Criteria:**
  1. **Given** akun valid dengan role `Student`/`Lecturer`/`Staff` dan status `Active`, **When** user mengirim kredensial benar, **Then** sistem mengembalikan HTTP `200` + token sesi dalam `< 500ms` dan mengarahkan ke `Booking Dashboard`.
  2. **Given** akun valid dengan role `Administrator` atau `FacilityManager`, **When** login berhasil, **Then** sistem mengarahkan ke `Admin Dashboard` (Admin dapat mutasi data; Facility Manager hanya *read-only* laporan & jadwal).
  3. **Given** password salah atau akun `Inactive`, **When** user mencoba login, **Then** sistem mengembalikan HTTP `401`/`403` dengan pesan spesifik inline tanpa mengosongkan kolom identifier.
  4. **Given** field kosong, **When** tombol Login ditekan, **Then** validasi klien menahan request dan menampilkan error di bawah field terkait.
- **Technical & Telemetry Notes:** Hash password menggunakan `Argon2id`. Catat event `auth.login.success` dan `auth.login.failure` dengan atribut `role`.

#### US-02 — Lihat Jadwal & Ketersediaan Slot Real-Time
- **User Story:** *As a Student/Lecturer/Staff, I want to view all 4 sports facilities and inspect hourly slots (06:00–19:00 WIB) by date, so that I can find an open court in under 10 seconds.*
- **Acceptance Criteria:**
  1. **Given** lapangan berstatus `Active` dan tanggal dipilih ≥ hari ini, **When** user membuka detail lapangan, **Then** sistem menampilkan tepat 13 slot 1-jam (`06:00–07:00` hingga `18:00–19:00`) dalam `< 400ms` dengan status jelas (`Available`, `Booked`, `My Booking`, `Past`).
  2. **Given** lapangan berstatus `Maintenance` atau ada blokir pemeliharaan pada jam tertentu, **When** user membuka jadwal, **Then** slot terkait ditampilkan tidak dapat diklik dengan label `Maintenance` dan alasan singkat.
  3. **Given** slot hari ini sudah melewati waktu WIB sekarang, **When** halaman dimuat, **Then** slot masa lalu otomatis berstatus `Past` (disabled).
  4. **Given** koneksi terputus saat memuat jadwal, **When** request gagal, **Then** tampilan menunjukkan *inline error banner* + tombol `Coba Lagi` tanpa layar kosong putih.

#### US-03 — Pemesanan Slot Atomik (Anti-Double-Booking) & E-Receipt
- **User Story:** *As a registered user, I want to book an available 1-hour slot and immediately receive a digital E-Receipt, so that my court reservation is guaranteed without double booking.*
- **Acceptance Criteria:**
  1. **Given** slot `08:00–09:00` pada Lapangan Basket berstatus `Available` dan user belum memiliki booking aktif pada tanggal & jam tersebut, **When** user mengonfirmasi pemesanan, **Then** sistem menyimpan booking dalam 1 transaksi DB, mengembalikan HTTP `201` dengan `booking_code`, mengubah status slot menjadi `Booked` secara real-time, dan menampilkan layar `E-Receipt`.
  2. **Given** 2 user menekan konfirmasi untuk lapangan, tanggal, dan jam yang persis sama secara bersamaan (*concurrent request*), **When** kedua request tiba di server, **Then** tepat **1 request** berhasil (`201`) dan **1 request** ditolak (`409 Conflict`: *"Slot baru saja dipesan pengguna lain"*) sambil me-refresh grid slot.
  3. **Given** user sudah memesan Lapangan Futsal pada `10:00–11:00` tanggal yang sama, **When** user mencoba memesan Lapangan Basket di jam `10:00–11:00` tanggal yang sama, **Then** sistem menolak (`409 Conflict`: *"Anda sudah memiliki reservasi aktif pada slot waktu ini"*).
  4. **Given** user menekan tombol konfirmasi, **When** request sedang diproses, **Then** tombol masuk state `loading` (disabled) untuk mencegah *double tap*.

#### US-04 — Riwayat Booking & Pembatalan
- **User Story:** *As a user with an active booking, I want to view my booking history and cancel an upcoming reservation before play time, so that other campus members can use the freed slot.*
- **Acceptance Criteria:**
  1. **Given** user memiliki booking `Active` dengan `start_time > waktu WIB saat ini`, **When** user mengonfirmasi pembatalan melalui dialog konfirmasi, **Then** status booking berubah menjadi `Cancelled`, `cancelled_at` tercatat, dan slot langsung kembali berstatus `Available`.
  2. **Given** waktu sekarang sudah ≥ `start_time` booking, **When** user membuka detail booking, **Then** tombol `Batalkan` disembunyikan/dinonaktifkan dan API menolak (`422 Unprocessable Entity`) jika dipanggil paksa.
  3. **Given** user belum pernah membuat reservasi, **When** tab `My Bookings` dibuka, **Then** tampil *empty state* informatif dengan CTA primer `Cari Lapangan`.

#### US-05 — Admin: Kelola Lapangan & Jadwal Operasional
- **User Story:** *As a Sports Facility Administrator, I want to add/edit courts, set maintenance windows, and adjust operating hours, so that schedule availability always reflects physical facility conditions.*
- **Acceptance Criteria:**
  1. **Given** user login sebagai `Administrator`, **When** admin mengubah status Lapangan Voli menjadi `Maintenance`, **Then** seluruh slot mendatang yang belum berjalan langsung terkunci sebagai `Maintenance` dan tidak bisa dibooking user baru.
  2. **Given** user login sebagai `Student` atau `FacilityManager`, **When** mencoba mengakses endpoint mutasi `/api/admin/facilities`, **Then** sistem menolak dengan HTTP `403 Forbidden`.

#### US-06 — Laporan Reservasi Harian & Bulanan
- **User Story:** *As an Administrator or Facility Manager, I want to generate daily and monthly reservation reports, so that I can evaluate court utilization and cancellation trends.*
- **Acceptance Criteria:**
  1. **Given** user login sebagai `Administrator` atau `FacilityManager`, **When** memilih tipe `Daily` (`YYYY-MM-DD`) atau `Monthly` (`YYYY-MM`), **Then** sistem menampilkan dalam `< 2 detik`: Total Booking, Total Pembatalan, Persentase Utilisasi per Lapangan (4 lapangan), Jam Tersibuk, dan tabel rincian transaksi.
  2. **Given** periode yang dipilih tidak memiliki transaksi, **When** laporan diminta, **Then** metrik menampilkan `0` (`tabular-nums`) dan tabel menampilkan *empty state* rapi tanpa crash.

---

## 5. Arsitektur & Skema Database (PostgreSQL — Anti Double Booking)

### 5.1 Entity & Class Mapping (Sinkron dengan Class Diagram Task 4b)

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    SPORTS_FACILITIES ||--o{ BOOKINGS : reserved_in
    SPORTS_FACILITIES ||--o{ SCHEDULE_OVERRIDES : has
    USERS ||--o{ SCHEDULE_OVERRIDES : manages
    USERS ||--o{ REPORTS : generates

    USERS {
        uuid id PK
        varchar identifier UK "Email BINUS / NIM / NIP"
        varchar full_name
        varchar password_hash
        varchar role "student|lecturer|staff|admin|facility_manager"
        varchar status "active|inactive"
        timestamptz created_at
    }

    SPORTS_FACILITIES {
        uuid id PK
        varchar name "Lapangan Basket"
        varchar sport_type "basketball|futsal|volleyball|badminton"
        varchar status "active|maintenance|inactive"
        time open_time "06:00"
        time close_time "19:00"
        int slot_duration_minutes "60"
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        varchar booking_code UK "BNS-YYYYMMDD-NNN"
        uuid user_id FK
        uuid facility_id FK
        date booking_date
        smallint slot_hour "6..18 (06:00-19:00)"
        varchar status "active|cancelled|completed|expired"
        timestamptz created_at
        timestamptz cancelled_at
    }

    SCHEDULE_OVERRIDES {
        uuid id PK
        uuid facility_id FK
        date override_date
        smallint slot_hour "NULL = full day maintenance"
        varchar reason
        uuid created_by FK
    }

    REPORTS {
        uuid id PK
        varchar report_type "daily|monthly"
        varchar period_key "YYYY-MM-DD or YYYY-MM"
        jsonb summary_payload
        uuid generated_by FK
        timestamptz generated_at
    }
```

### 5.2 DDL Inti Anti-Double-Booking (PostgreSQL)

```sql
-- 1. Pastikan 1 lapangan tidak dapat dipesan 2 kali pada tanggal & jam yang sama
CREATE UNIQUE INDEX uq_active_facility_slot
ON bookings (facility_id, booking_date, slot_hour)
WHERE status = 'active';

-- 2. Pastikan 1 pengguna hanya dapat memesan 1 fasilitas pada tanggal & jam yang sama
CREATE UNIQUE INDEX uq_active_user_slot
ON bookings (user_id, booking_date, slot_hour)
WHERE status = 'active';

-- 3. Validasi jam operasional 06:00 - 19:00 (slot mulai jam 06 s.d. 18)
ALTER TABLE bookings
ADD CONSTRAINT chk_valid_slot_hour CHECK (slot_hour >= 6 AND slot_hour <= 18);
```

### 5.3 Kontrak REST API (Siap untuk Rust `Axum` maupun Supabase Edge/RPC)

| Method & Endpoint | Aktor | Fungsi IPO |
| :--- | :--- | :--- |
| `POST /api/v1/auth/login` | Public | `UserLogin()` |
| `GET /api/v1/facilities?date=YYYY-MM-DD` | Authenticated | `ViewFacilitySchedule()` |
| `GET /api/v1/facilities/{id}/availability?date=YYYY-MM-DD` | Authenticated | `CheckCourtAvailability()` |
| `POST /api/v1/bookings` | Student, Lecturer, Staff | `CreateReservation()` + `UpdateCourtAvailability()` |
| `GET /api/v1/bookings/me` | Student, Lecturer, Staff | `ViewBookingHistory()` |
| `POST /api/v1/bookings/{id}/cancel` | Owner / Admin | `CancelReservation()` + `UpdateCourtAvailability()` |
| `POST /api/v1/admin/facilities` & `PATCH /api/v1/admin/facilities/{id}` | Administrator | `ManageFacilitiesAndSchedule()` |
| `POST /api/v1/admin/schedule-overrides` | Administrator | `ManageFacilitiesAndSchedule()` (Maintenance) |
| `GET /api/v1/reports?type=daily&period=YYYY-MM-DD` | Admin, Facility Manager | `GenerateReservationReport()` |

---

## 6. FigCraft Design System & UI Blueprint (`figcraft-anti-slop-ui`)

### 6.1 Aesthetic Direction & Visual Thesis
- **Tema Visual:** **"Apple Modern Athletic Precision"** — memadukan kebersihan visual ala referensi **Finora / SwiftGo** dengan palet **Apple Modern** (`#F5F5F7`, `#1D1D1F`, `#AAAAAA`, `#007AFF`). Permukaan off-white bersih, kartu hero charcoal `#1D1D1F` yang berwibawa, *segmented control* modern, dan aksen biru elektrik `#007AFF` yang tajam untuk aksi primer.
- **Anti-Slop Positioning:**
  - **TIDAK ADA** gradasi ungu-indigo-cyan, *neon glow*, *glassmorphism* berlebihan, kartu 3-kolom penuh ikon tak berhierarki, atau emoji di header UI.
  - **TIDAK ADA** warna mentah `#000000` di atas `#FFFFFF`; memakai tinted neutral `#F5F5F7` dan charcoal `#1D1D1F` dengan *hairline border* `1px`.
- **Identitas Warna (Apple Modern + WCAG 2.2 AA+):**
  - **Canvas & Surface:** `#F5F5F7` (canvas) + `#FFFFFF` (surface-1) + `#EBEBF0` (surface-2) + `#AAAAAA` (muted divider/icon chrome).
  - **Ink & Hero:** `#1D1D1F` (charcoal primary ink & hero card) + `#515154` / `#6E6E73` (secondary/muted text dengan kontras `>= 4.5:1`).
  - **Primary Accent:** `#007AFF` (Apple Modern Blue, hover `#0062CC`, soft tint `#EBF4FF`).
  - **Semantic Slot Colors:** Hijau tenang (`#146C3B` / `#EAF7EF`) untuk `Available`, Neutral (`#515154` / `#EFEFF4`) untuk `Booked`, Blue (`#007AFF` / `#EBF4FF`) untuk `My Booking`, Crimson (`#B42318` / `#FEF2F2`) untuk `Maintenance`/`Cancelled`.

### 6.2 Semantic Design Tokens (Tailwind / CSS / Flutter `ThemeExtension`)

```css
:root {
  /* Surfaces — Apple Modern */
  --bg-canvas: #F5F5F7;
  --bg-surface-1: #FFFFFF;
  --bg-surface-2: #EBEBF0;
  --border-subtle: #DFDFE5;
  --border-muted: #AAAAAA;

  /* Ink / Typography (Contrast >= 4.5:1) */
  --ink-primary: #1D1D1F;
  --ink-secondary: #515154;
  --ink-muted: #6E6E73;

  /* Brand & Accent */
  --brand-primary: #007AFF;
  --brand-primary-hover: #0062CC;
  --brand-primary-soft: #EBF4FF;
  --brand-primary-border: #B3D7FF;

  /* Slot Semantic States */
  --state-available-fg: #146C3B;
  --state-available-bg: #EAF7EF;
  --state-available-border: #B7E4C7;

  --state-booked-fg: #515154;
  --state-booked-bg: #EFEFF4;
  --state-booked-border: #D8D8DF;

  --state-maintenance-fg: #B42318;
  --state-maintenance-bg: #FEF2F2;
  --state-maintenance-border: #F5C2C0;

  /* Typography */
  --font-display: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Plus Jakarta Sans', sans-serif;
  --font-body: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
  --font-mono: 'SF Mono', 'JetBrains Mono', ui-monospace, monospace; /* tabular-nums wajib */

  /* Spatial & Concentric Radii (4px / 8px rhythm) */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;

  --radius-card: 16px;      /* outer = inner (8px) + padding (8px) */
  --radius-control: 12px;
  --radius-slot: 8px;
  --radius-pill: 999px;

  /* Motion (GPU-composited only) */
  --ease-snappy: cubic-bezier(0.2, 0, 0, 1);
  --dur-fast: 150ms;
  --dur-base: 200ms;
}
```

### 6.3 Arsitektur 6 Layar Utama & Aturan Komponen

1. **Login Screen (Mobile & Web Split)**
   - Header tipografi tegas: *BINUS @Malang Sports Facility* + subjudul singkat, form bersih (Identifier + Password toggle), validasi inline, tanpa ilustrasi generik besar yang memakan layar HP.
2. **Home / Facility Schedule (User)**
   - **Date Strip Horizontal** (7 hari ke depan, `tabular-nums`, target sentuh `≥ 44px`).
   - **4 Facility Cards** dengan hierarki jelas: Nama Lapangan (`Basket`, `Futsal`, `Voli`, `Bulu Tangkis`), badge status (`Aktif` / `Maintenance`), indikator kapasitas real-time (mis. `7 / 13 slot tersedia` pakai `tabular-nums`), dan *mini-timeline bar* visual untuk memindai kepadatan jam 06–19 sekilas.
3. **Court Availability & Slot Picker (User)**
   - Grid 2–3 kolom slot waktu 1 jam (`06:00–07:00` s.d. `18:00–19:00`, monospace `tabular-nums`, tinggi minimal `48px`).
   - Legenda status ringkas di atas grid (`Tersedia`, `Terisi`, `Pesanan Anda`, `Maintenance`).
   - **Sticky Bottom Action Bar** muncul mulus (`transform: translateY`, `180ms`) saat 1 slot dipilih → menampilkan ringkasan slot + tombol primer `Konfirmasi Reservasi`.
4. **E-Receipt & Booking Confirmation Modal/Screen**
   - Desain ala *boarding pass / athletic pass*: Kode Booking besar (`BNS-20261209-004`, monospace), nama lapangan, tanggal, jam main, nama & NIM/NIP pemesan, status pill `Terkonfirmasi`, dan QR code *(siap untuk P1 Check-in)*.
5. **My Bookings (Active & History)**
   - Segmented control (`Aktif` | `Riwayat`).
   - Kartu booking dengan tombol sekunder destruktif `Batalkan Reservasi` (hanya aktif jika sebelum jam main, selalu membuka dialog konfirmasi eksplisit).
6. **Admin & Facility Manager Workspace (Responsive Web & Mobile)**
   - **Tab Fasilitas & Jadwal (Admin only):** Toggle status lapangan (`Aktif`/`Maintenance`), form tambah/edit lapangan, dan blokir jadwal pemeliharaan.
   - **Tab Laporan (Admin & Facility Manager):** Filter `Harian` / `Bulanan` + Date/Month picker, 3 KPI bersih (`Total Reservasi`, `Tingkat Utilisasi %`, `Tingkat Pembatalan %` — tanpa badge pertumbuhan palsu!), grafik batang horizontal utilisasi per lapangan, dan tabel riwayat yang rapi (`tabular-nums`).

### 6.4 Matriks State Wajib (Semua Layar)
- **Interactive controls:** `default`, `hover`, `pressed` (`scale(0.98)`), `focus-visible` (`2px solid #005A9C` offset `2px`), `disabled`, `loading` (spinner inline tanpa mengubah lebar tombol).
- **Data views:** `loading` (skeleton presisi mengikuti tinggi kartu/slot agar zero CLS), `empty` (ilustrasi garis tipis + pesan jelas + CTA), `overflow` (nama panjang di-truncate dengan elipsis rapi), `error` (pesan recovery inline + tombol retry).

### 6.5 Anti-Slop Craft Audit Checklist
- [x] Nol gradasi ungu-cyan, nol neon glow, nol emoji pada label/header UI produk.
- [x] Skala spasi ketat `4px/8px` dan radius konsentris (`card 16px = padding 8px + slot 8px`).
- [x] `tabular-nums` diterapkan pada seluruh slot waktu, hitungan slot, kode booking, dan angka laporan.
- [x] Target sentuh mobile `≥ 44px`, rasio kontras teks `≥ 4.5:1`, dukungan `prefers-reduced-motion`.
- [x] Seluruh 5 aktor dan 9 fungsi IPO terpetakan ke layar tanpa *dead screen*.

---

## 7. Critical Path, Risiko, & Unblock Actions

| Risiko / Blocker | Dampak | Mitigasi / Aksi Segera |
| :--- | :--- | :--- |
| **Double booking saat *peak hour*** (mis. jam 06:00 berebut slot) | Konflik fisik di GOR | Tegakkan 2 *Partial Unique Index* di PostgreSQL + transaksi atomik (`409 Conflict` handling di UI) |
| **Pilihan Backend belum dikunci** (`Rust Axum + PostgreSQL` vs `Supabase`) | Menunda setup repo backend | Kunci keputusan backend sebelum Sprint 1 dimulai |
| **Build final iOS dari Windows** | Tidak bisa compile `.ipa` lokal di Windows | Develop & uji di Android + Chrome Web di Windows; gunakan **Codemagic / GitHub Actions macOS** saat butuh build iOS |
| **Ketidaksinkronan dengan Task 3 & 4 teman** | Beda nama peran/kelas saat presentasi | Bagikan Bagian 2, 3, dan 5 dokumen ini ke temanmu sebagai acuan bersama |

### Definition of Ready (DoR) & Definition of Done (DoD)
- **DoR:** PRD & token desain disetujui, pilihan backend dikunci, kontrak JSON endpoint final.
- **DoD:** Seluruh Acceptance Criteria `Given/When/Then` lulus uji otomatis (unit + integration test anti-double-booking), lolos `flutter analyze` & `cargo clippy` tanpa error, semua state UI (`loading/empty/error`) terverifikasi, dan aplikasi jalan lancar di Android/Web.
