# BINUS @Malang GOR — Sports Facility Booking System (PDM)

Sistem reservasi **Lapangan Serbaguna GOR BINUS @Malang** (Mode Basket, Futsal, Voli, Bulu Tangkis · `06:00–19:00 WIB` · slot 1 jam anti *double-booking*) dengan backend **Rust (`Axum` + SQLite)** dan frontend **Flutter** bergaya **Pure Glassmorphism + Sans & Serif (Light `#FFFFFF` & Dark `#17191E`)**.

## Struktur Proyek

```text
D:\Project\Others\PDM\
├── PDM.figcraft                 # 14 Frame FigCraft (7 Light Pure White + 7 Dark Grayish-Black)
├── run-app.ps1                  # 1-Click Launcher (Jendela Aplikasi Mandiri / Android / APK)
├── Design\
│   └── figcraft-preview.html    # Prototipe interaktif Web (Light & Dark Glass switch)
├── PRD\
│   └── PRD-BINUS-Sports-Booking.md
└── Apps\
    ├── backend\                 # Rust Axum + SQLite REST API (http://localhost:8080)
    ├── mobile\                  # Aplikasi Flutter (Android, iOS, Windows, App Window)
    └── web\                     # Web Alternatif Interaktif (React + Vite + Tailwind + Supabase)
```

### Menjalankan Alternatif Web (`Apps/web`)
```powershell
cd D:\Project\Others\PDM\Apps\web
npm install
npm run dev
```
Untuk menyambungkan langsung ke **Supabase** (PostgreSQL + Realtime):
1. Jalankan skema SQL di `Apps/web/supabase/schema.sql` pada SQL Editor proyek Supabase Anda.
2. Salin `Apps/web/.env.example` menjadi `Apps/web/.env` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
*(Tanpa `.env`, aplikasi web otomatis berjalan dalam Local Interactive Demo Mode dengan validasi anti double-booking identik).*

---

## Cara Menjalankan sebagai Aplikasi

### Opsi 1 — Jendela Aplikasi Mandiri di Windows (Paling Cepat, Tanpa Tab Browser)
Jalankan 1 perintah ini dari folder root `D:\Project\Others\PDM`:
```powershell
powershell -ExecutionPolicy Bypass -File .\run-app.ps1
```
Script ini otomatis:
1. Menyalakan server backend Rust (`http://localhost:8080`).
2. Menyiapkan paket aplikasi Flutter (tambahkan `-Rebuild` jika baru mengedit kode Dart).
3. Membuka aplikasi dalam **jendela aplikasi mandiri berukuran layar ponsel (`420×880`)** tanpa *address bar* maupun tab browser.

### Opsi 2 — Langsung di HP Android (USB Debugging) atau Build File `.apk`
Android SDK 36 sudah terdeteksi siap di komputer ini:
- **Jalankan langsung ke HP Android (colok kabel USB + aktifkan USB Debugging):**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\run-app.ps1 -Target android
  ```
- **Buat file installer `.apk` untuk dikirim & di-install di HP Android:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\run-app.ps1 -Target apk
  ```
  File `.apk` akan tersimpan di `Apps\mobile\build\app\outputs\flutter-apk\app-release.apk`.
  *(Catatan: Jika dijalankan dari HP fisik ke backend di laptop, tekan **"Atur Alamat Server"** di layar Login lalu isi IP Wi-Fi laptop Anda, misal `http://192.168.1.10:8080`).*

### Opsi 3 — Native Windows `.exe`
Folder runner `Apps\mobile\windows` sudah diaktifkan. Jika Anda meng-install **Visual Studio Build Tools (*Desktop development with C++*)**, Anda juga bisa menjalankan:
```powershell
cd D:\Project\Others\PDM\Apps\mobile
flutter run -d windows
```

---

## Akun Demo (5 Aktor — Sandi: `binus2026`)
| Peran | NIM / NIP / Kode | Email |
| :--- | :--- | :--- |
| Mahasiswa (`student`) | `2702248190` | `christian.immanuel@binus.ac.id` |
| Dosen (`lecturer`) | `D5192` | `hendra.wijaya@binus.ac.id` |
| Staf (`staff`) | `S1048` | `rina.kusuma@binus.ac.id` |
| Admin GOR (`admin`) | `ADM-01` | `gor.admin@binus.ac.id` |
| Pengelola Fasilitas (`facility_manager`) | `MGR-01` | `facility.mgr@binus.ac.id` |
