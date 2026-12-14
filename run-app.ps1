param(
  [ValidateSet("desktop-app", "android", "apk")]
  [string]$Target = "desktop-app",
  [switch]$Rebuild
)

$ErrorActionPreference = "Stop"
$Root       = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $Root "Apps\backend"
$MobileDir  = Join-Path $Root "Apps\mobile"
$WebBuild   = Join-Path $MobileDir "build\web\index.html"

if ($Target -eq "android") {
  Write-Host "==> Menjalankan aplikasi langsung ke HP Android terhubung..." -ForegroundColor Cyan
  Set-Location $MobileDir
  flutter run --no-pub
  exit 0
}

if ($Target -eq "apk") {
  Write-Host "==> Membangun file installer Android (.apk)..." -ForegroundColor Cyan
  Set-Location $MobileDir
  flutter build apk --release --no-pub
  $apkPath = Join-Path $MobileDir "build\app\outputs\flutter-apk\app-release.apk"
  Write-Host "    APK siap di: $apkPath" -ForegroundColor Green
  exit 0
}

# 1. Pastikan paket aplikasi Flutter sudah ter-compile
if ($Rebuild -or -not (Test-Path $WebBuild)) {
  Write-Host "==> [1/2] Mengompilasi paket aplikasi Flutter..." -ForegroundColor Cyan
  Set-Location $MobileDir
  flutter build web --release --no-pub
} else {
  Write-Host "==> [1/2] Paket aplikasi siap (gunakan -Rebuild jika mengedit kode Dart)." -ForegroundColor Green
}

# 2. Jalankan 1 server Rust Axum terpadu (API + Static App di http://127.0.0.1:8080, TANPA Python http.server!)
Write-Host "==> [2/2] Menyiapkan Server Aplikasi Rust (http://127.0.0.1:8080)..." -ForegroundColor Cyan

# Cek apakah server Rust terbaru sudah melayani halaman aplikasi di /
$appReady = $false
try {
  $chk = Invoke-WebRequest -Uri "http://127.0.0.1:8080/" -UseBasicParsing -TimeoutSec 2
  if ($chk.StatusCode -eq 200 -and $chk.Content -match "flutter") {
    $appReady = $true
  }
} catch {}

if (-not $appReady) {
  # Hentikan instance backend lama agar binary release terbaru naik di port 8080
  Get-Process -Name "binus-sports-backend" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 600

  $ReleaseExe = Join-Path $BackendDir "target\release\binus-sports-backend.exe"
  if (Test-Path $ReleaseExe) {
    Write-Host "    Menyalakan binary server Rust terpadu (release) di background..." -ForegroundColor Yellow
    Start-Process -FilePath $ReleaseExe -WorkingDirectory $BackendDir -WindowStyle Minimized
  } else {
    Write-Host "    Menyalakan server Rust terpadu di background..." -ForegroundColor Yellow
    Start-Process powershell -WorkingDirectory $BackendDir -WindowStyle Minimized -ArgumentList "-NoExit", "-Command", "cargo run --release"
  }

  for ($i = 0; $i -lt 35; $i++) {
    Start-Sleep -Seconds 1
    try {
      $resp = Invoke-WebRequest -Uri "http://127.0.0.1:8080/health" -UseBasicParsing -TimeoutSec 2
      if ($resp.StatusCode -eq 200) {
        $appReady = $true
        break
      }
    } catch {}
  }
}

$ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$appUrl = "http://127.0.0.1:8080/?v=$ts"
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$edge   = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"

if (Test-Path $chrome) {
  Start-Process $chrome -ArgumentList "--app=$appUrl", "--window-size=412,868"
} elseif (Test-Path $edge) {
  Start-Process $edge -ArgumentList "--app=$appUrl", "--window-size=412,868"
} else {
  Start-Process $appUrl
}

Write-Host "Selesai! Jendela aplikasi BINUS @Malang GOR telah terbuka (dilayani langsung oleh Rust Axum tanpa Python http.server)." -ForegroundColor Green
