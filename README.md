<div align="center">

<img src="src-tauri/icons/icon.png" alt="Gestry Logo" width="84" height="84" />

# Gestry

**Dynamic Island Always-On-Top, Kontrol Gestur Udara & Asisten Aktivitas Harian untuk Windows**

[![Version](https://img.shields.io/badge/version-0.1.0--beta-D4FF00?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0078D4?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Stack](https://img.shields.io/badge/built%20with-Tauri%20v2%20%2B%20React%2019%20%2B%20Rust-39FF88?style=flat-square&labelColor=141412)](#tech-stack)
[![Privacy](https://img.shields.io/badge/camera-100%25%20local%20offline-FFB800?style=flat-square&labelColor=141412)](#privasi--keamanan)

[**Website Resmi**](https://gestry.vercel.app) · [**Unduh Windows (.exe)**](https://github.com/R16-Code/Gestry/releases/latest) · [**Tonton Demo**](#demo) · [**Laporkan Bug**](https://github.com/R16-Code/Gestry/issues)

</div>

---

**Gestry** adalah aplikasi pendamping desktop ringan (`2.31 MB`) bergaya **Dark Neo-Brutalist** yang menghadirkan **Dynamic Island adaptif** di layar Windows Anda. Kontrol media dari tangan tanpa menyentuh keyboard, buka paket aplikasi kerja dalam satu klik, lindungi privasi layar saat ada yang mengintip, dan simpan file penting lewat drag-and-drop—dengan seluruh pemrosesan kamera **100% lokal di perangkat**.

> [!NOTE]
> Jika Anda men-deploy landing page di folder `website/` ke domain Vercel lain, perbarui tautan **Website Resmi** di atas agar mengarah ke URL live milik Anda.

---

## Demo

<div align="center">

[![Tonton Video Demo Gestry](docs/demo-preview.png)](https://github.com/R16-Code/Gestry/raw/main/website/public/demo.mp4)

*Klik gambar di atas untuk memutar / mengunduh video demo `demo.mp4` (1080p, 32 detik), atau kunjungi [Website Resmi Gestry](https://gestry.vercel.app#demo).*

</div>

<!-- Opsional: Untuk menampilkan pemutar video inline langsung di GitHub README, edit file ini di browser GitHub lalu drag-and-drop file demo.mp4 ke editor dan ganti blok gambar di atas dengan URL https://github.com/user-attachments/assets/... yang dihasilkan. -->

---

## Fitur Utama

| Fitur | Ringkasan Kemampuan |
| :--- | :--- |
| **Dynamic Island Adaptif** | Kapsul *always-on-top* dengan mode **Auto-Peek Slim** agar tidak menutupi tab browser, 3 pilihan posisi (`Atas Tengah`, `Atas Kanan`, `Bawah Tengah`), serta pintasan global `Alt + G` dan 4 tab ringkas (**Utama**, **Timer**, **AI**, **Shelf**). |
| **Mode Aktivitas (Multi-App)** | Buat preset kerja (misalnya *Mode Kerja*: **WhatsApp + Antigravity + Chrome**) untuk meluncurkan beberapa aplikasi Windows sekaligus via `shell:AppsFolder`, opsional Timer Fokus & Peek Guard, serta pin ke **Kontrol Cepat**. |
| **Kontrol Gestur Udara** | Ditenagai **MediaPipe** lokal: jepit ibu jari-telunjuk lalu naik-turunkan tangan untuk mengatur volume speaker Windows (*Core Audio*), plus aksi kustom untuk telapak terbuka, geser kiri/kanan, dan pose `1–4` jari. |
| **Windows SMTC, TWS & Wi-Fi** | Mendeteksi lagu/video aktif dari **Spotify, Chrome, YouTube, Netflix, atau VLC** tanpa login, sekaligus memantau koneksi **TWS Bluetooth** dan **Wi-Fi** secara *real-time*. |
| **Timer, Watchdog & Peek Guard** | Hitung mundur Timer Fokus kustom (`1–180` menit) langsung di notch, **Focus Watchdog** untuk mengingatkan saat membuka aplikasi distraksi, dan **Peek Guard** yang menutup layar otomatis saat webcam mendeteksi wajah kedua di belakang Anda. |
| **Drop Shelf (Drag-and-Drop)** | Tarik file, foto (dengan pratinjau thumbnail), folder, atau tautan dari **Windows File Explorer** langsung ke atas kapsul Dynamic Island untuk dibuka ulang dalam satu klik. |
| **Asisten AI (BYOK + Offline)** | Mendukung **Google Gemini** (deteksi model *live* + *auto-fallback*), **Groq**, **OpenRouter**, dan **OpenAI** memakai API Key Anda sendiri, atau *parser* perintah offline. |

> [!IMPORTANT]
> **Disclaimer Asisten AI & Spotify:** Untuk perintah Spotify, Gestry membuka aplikasi Spotify desktop atau mencari kueri lalu menekan sinyal Putar/Jeda OS—bukan memilih lagu spesifik di dalam UI Spotify via API akun berbayar. Untuk perintah multi-aplikasi, gunakan **Mode Aktivitas** atau nama aplikasi yang terpasang di Windows.

---

## Instalasi

### Rilis Biner (Windows 10 / 11 64-bit)

1. Unduh installer terbaru **`Gestry_0.1.0_x64-setup.exe`** (`2.31 MB`) dari halaman [**GitHub Releases**](https://github.com/R16-Code/Gestry/releases/latest) atau [**Website Gestry**](https://gestry.vercel.app/#unduh).
2. Jalankan installer dan ikuti panduan hingga selesai. Gestry akan berjalan di **System Tray** dengan Dynamic Island aktif di bagian atas layar.
3. Tekan `Alt + G` kapan saja untuk menyembunyikan atau memunculkan Dynamic Island.

<details>
<summary>Catatan Windows Defender SmartScreen</summary>

Karena rilis open-source `v0.1.0` saat ini belum menggunakan sertifikat *Code Signing* berbayar, Windows dapat menampilkan dialog *"Windows protected your PC"* pada peluncuran pertama. Klik **More info** lalu pilih **Run anyway** untuk melanjutkan, atau *build* langsung dari kode sumber menggunakan langkah di bawah.

</details>

---

## Privasi & Keamanan

- **100% Kamera Lokal:** Deteksi wajah dan tangan MediaPipe sepenuhnya berjalan di perangkat Anda; tidak ada frame video atau foto yang direkam maupun diunggah ke server mana pun.
- **API Key Tersimpan Lokal (BYOK):** Kunci AI bersifat opsional dan hanya disimpan secara lokal di komputer Anda.
- **Native Windows Integration:** Akses media (`Windows.Media.Control`), volume (`IAudioEndpointVolume`), perangkat audio/Wi-Fi, dan peluncuran aplikasi (`shell:AppsFolder`) dijalankan secara native melalui backend Rust tanpa layanan latar eksternal.

---

## Tech Stack

- **Desktop Shell & Backend:** [Tauri v2](https://v2.tauri.app/) · Rust · `windows` crate (`Media_Control`, `Networking_Connectivity`, `Win32_Media_Audio`, `SendInput`)
- **Frontend Desktop & Web:** React 19 · TypeScript · Vite 6 · Tailwind CSS v4
- **Computer Vision:** `@mediapipe/tasks-vision` (`FaceDetector` & `HandLandmarker`)
- **Demo Video Motion Graphic:** Remotion 4

---

## Struktur Proyek

```text
Gestry/
├── src/                 # Frontend aplikasi desktop (Dashboard & Dynamic Island UI)
├── src-tauri/           # Backend Rust, Win32/WinRT API integration, konfigurasi & ikon
├── website/             # Landing page & halaman unduhan (siap deploy ke Vercel)
├── video/               # Workspace Remotion untuk render video demo 1080p
├── docs/                # Aset dokumentasi (pratinjau demo README)
└── package.json         # Skrip build utama aplikasi desktop
```

---

## Pengembangan Lokal

### Prasyarat (Windows)

- **Node.js** 20+
- **Rust Toolchain** (`stable-x86_64-pc-windows-msvc`) + Visual Studio C++ Build Tools + WebView2 Runtime

### Perintah Utama

```powershell
# 1. Pasang dependensi aplikasi desktop
npm install

# 2. Jalankan preview web UI saja
npm run dev

# 3. Jalankan aplikasi desktop penuh dalam mode dev (Tauri hot-reload)
npm run desktop:dev

# 4. Cek TypeScript dan build executable + installer Windows (.exe)
npm run typecheck
npm run desktop:build
```

Output *build* desktop:
- Executable mandiri: `src-tauri/target/release/gestry.exe`
- Installer Windows (NSIS): `src-tauri/target/release/bundle/nsis/Gestry_0.1.0_x64-setup.exe`

```powershell
# Menjalankan atau mem-build landing page (folder website/)
cd website
npm install
npm run dev
npm run build
```

---

<div align="center">
  Dibuat untuk produktivitas harian di Windows · <a href="https://github.com/R16-Code/Gestry">github.com/R16-Code/Gestry</a>
</div>
