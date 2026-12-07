<div align="center">

<img src="src-tauri/icons/icon.png" alt="Gestry Logo" width="84" height="84" />

# Gestry

**Dynamic Island Always-On-Top, Kontrol Gestur Udara & Asisten Aktivitas Harian untuk Windows**

[![Version](https://img.shields.io/badge/version-0.3.0--beta-D4FF00?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0078D4?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Stack](https://img.shields.io/badge/built%20with-Tauri%20v2%20%2B%20React%2019%20%2B%20Rust-39FF88?style=flat-square&labelColor=141412)](#tech-stack)
[![Privacy](https://img.shields.io/badge/camera-100%25%20local%20offline-FFB800?style=flat-square&labelColor=141412)](#privasi--keamanan)
[![License: MIT](https://img.shields.io/badge/license-MIT-F5F2EB?style=flat-square&labelColor=141412)](LICENSE)

[**Website Resmi**](https://gestry.vercel.app) · [**Unduh Windows (.exe)**](https://github.com/R16-Code/Gestry/releases/latest) · [**Tonton Demo**](#demo) · [**Laporkan Bug**](https://github.com/R16-Code/Gestry/issues)

</div>

---

**Gestry** adalah aplikasi pendamping desktop ringan (`2.41 MB`) bergaya **Dark Neo-Brutalist** yang menghadirkan **Dynamic Island 5-tab adaptif** di layar Windows Anda. Kontrol media dari tangan tanpa menyentuh keyboard, pantau RAM/CPU & atur volume dari notch, buka paket aplikasi kerja dalam satu klik, ngobrol dengan Asisten AI dua-mode, gunakan 5 utilitas harian instan termasuk Riwayat Clipboard & Quick Capture, lindungi privasi layar saat ada yang mengintip, dan simpan file penting lewat drag-and-drop—dengan seluruh pemrosesan kamera **100% lokal di perangkat**.

---

## Demo

<div align="center">

<img src="docs/demo-preview.png" alt="Pratinjau Gestry untuk Windows" width="100%" />

*Tonton video demo interaktifnya langsung di [Website Resmi Gestry](https://gestry.vercel.app/#demo).*

</div>

---

## Fitur Utama

| Fitur | Ringkasan Kemampuan |
| :--- | :--- |
| **Dynamic Island 2.0 (Living Standby)** | Kapsul *always-on-top* yang tetap hidup saat standby dengan **mata mini interaktif (kedip, lirik, *micro-personality* spontan)**, jam *real-time*, status baterai/`AWAKE`, hover-expand **Album Art + judul lengkap + kontrol cepat**, **auto-collapse** saat klik di luar jendela, **sensitivitas hover** (`Cepat`/`Normal`/`Santai`), **8 ekspresi mata adaptif OS**, mode **Auto-Peek Slim**, pilihan **Multi-Monitor**, **5 Tema Aksen Warna**, tombol/shortcut `Alt + G`, dan **5 tab** (**Utama**, **Timer**, **AI**, **Shelf**, **Tools**). |
| **Mode Aktivitas (Multi-App)** | Buat preset kerja (misalnya *Mode Kerja*, *Mode Kuliah*) untuk meluncurkan banyak aplikasi Windows sekaligus via `shell:AppsFolder`, opsional Timer Fokus & Peek Guard, pin ke **Ringkasan**, serta dapat dipasang langsung ke **gestur tangan 1–4 jari**. |
| **Kontrol Gestur Udara** | Ditenagai **MediaPipe** lokal: jepit ibu jari-telunjuk lalu naik-turunkan tangan untuk mengatur volume speaker Windows (*Core Audio*), plus pemetaan bebas telapak terbuka, geser kiri/kanan, dan pose `1–4` jari. Saat *Kontrol Gestur* dimatikan, **Volume Jepit ikut terkunci**—hanya gestur pembangun (`Nyalakan / Matikan Gestur`) yang tetap aktif. |
| **Monitor 2×2, SMTC & Update Checker** | **Grid monitor sistem 2×2** di tab Utama (Daya + `AWAKE`, **RAM & CPU** *real-time*, Audio Mute + **scroll/klik bar volume**, dan **Wi-Fi** penuh), Album Art **Spotify/Chrome/YouTube/Netflix/VLC**, **TWS Bluetooth**, **Single-Instance**, **Onboarding 3 langkah**, **Auto-Start Windows**, dan **GitHub Release Update Checker**. |
| **Timer, Pengingat & Watchdog** | Hitung mundur Timer Fokus kustom (`1–180` menit) dan **Pengingat Jam harian** (`HH:MM`) dalam 1 panel terpadu, **Focus Watchdog** anti-distraksi, serta **Peek Guard** yang menutup layar otomatis saat webcam mendeteksi wajah kedua. |
| **Drop Shelf 2.0 & 5 Tools Harian** | Tarik file, foto (dengan pratinjau thumbnail), folder, atau tautan ke kapsul + **Quick Capture** screenshot langsung masuk Shelf & otomatis siap `Ctrl+V`. Plus **5 Tools Harian**: *Catatan Kilat & Checklist*, **Win32 Clipboard History** (pin, cari, jeda privasi), *Quick Snippets*, *Native Win32 Screen Color Picker*, dan *Keep Awake*. |
| **Asisten AI Interaktif** | Chat multi-turn mendukung **Google Gemini** (deteksi model *live* + *auto-fallback*), **Groq**, **OpenRouter**, dan **OpenAI** (BYOK lokal), lengkap dengan **kalkulator persentase/diskon & konverter satuan presisi** (offline), **cuaca real-time Open-Meteo**, pencarian Google, dan peluncur aplikasi Windows. |

> [!IMPORTANT]
> **Disclaimer Asisten AI & Spotify:** Untuk perintah Spotify, Gestry membuka aplikasi Spotify desktop atau mencari kueri lalu menekan sinyal Putar/Jeda OS—bukan memilih lagu spesifik di dalam UI Spotify via API akun berbayar. Untuk perintah multi-aplikasi, gunakan **Mode Aktivitas** atau nama aplikasi yang terpasang di Windows.

---

## Instalasi

### Rilis Biner (Windows 10 / 11 64-bit)

1. Unduh installer terbaru **`Gestry_0.3.0_x64-setup.exe`** (`2.41 MB`) dari halaman [**GitHub Releases**](https://github.com/R16-Code/Gestry/releases/latest) atau [**Website Gestry**](https://gestry.vercel.app/#unduh).
2. Jalankan installer dan ikuti panduan hingga selesai. Saat pertama kali dibuka, Gestry menyediakan **panduan cepat 3 langkah** untuk memilih posisi Dynamic Island dan preferensi awal.
3. Tekan `Alt + G` kapan saja untuk menyembunyikan atau memunculkan Dynamic Island, dan Gestry akan tetap siap di **System Tray**.

<details>
<summary>Catatan Windows Defender SmartScreen</summary>

Karena rilis open-source `v0.3.0` saat ini belum menggunakan sertifikat *Code Signing* berbayar, Windows dapat menampilkan dialog *"Windows protected your PC"* pada peluncuran pertama. Klik **More info** lalu pilih **Run anyway** untuk melanjutkan, atau *build* langsung dari kode sumber menggunakan langkah di bawah.

</details>

---

## Privasi & Keamanan

- **100% Kamera Lokal:** Deteksi wajah dan tangan MediaPipe sepenuhnya berjalan di perangkat Anda; tidak ada frame video atau foto yang direkam maupun diunggah ke server mana pun.
- **API Key Tersimpan Lokal (BYOK):** Kunci AI bersifat opsional dan hanya disimpan secara lokal di komputer Anda.
- **Native Windows Integration:** Akses media (`Windows.Media.Control`), volume (`IAudioEndpointVolume`), perangkat audio/Wi-Fi, power/sleep (`SetThreadExecutionState`), piksel warna layar (`GetPixel`), clipboard `FileDropList`, dan peluncuran aplikasi (`shell:AppsFolder`) dijalankan secara native melalui backend Rust tanpa layanan latar eksternal.

---

## Tech Stack

- **Desktop Shell & Backend:** [Tauri v2](https://v2.tauri.app/) · Rust · `windows` crate (`Media_Control`, `Networking_Connectivity`, `Win32_System_Power`, `Win32_System_SystemInformation`, `Win32_System_DataExchange`, `Win32_System_Memory`, `Win32_Graphics_Gdi`, `Win32_Media_Audio`, `SendInput`)
- **Frontend Desktop & Web:** React 19 · TypeScript · Vite 6 · Tailwind CSS v4
- **Computer Vision:** `@mediapipe/tasks-vision` (`FaceDetector` & `HandLandmarker`)
- **Demo Video Motion Graphic:** Remotion 4

---

## Struktur Proyek

```text
Gestry/
├── src/                 # Frontend aplikasi desktop (Dashboard 6-tab & Dynamic Island UI)
├── src-tauri/           # Backend Rust, Win32/WinRT API integration, single-instance & ikon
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
- Installer Windows (NSIS): `src-tauri/target/release/bundle/nsis/Gestry_0.3.0_x64-setup.exe`

```powershell
# Menjalankan atau mem-build landing page (folder website/)
cd website
npm install
npm run dev
npm run build
```

---

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

---

<div align="center">
  Dibuat untuk produktivitas harian di Windows · <a href="https://github.com/R16-Code/Gestry">github.com/R16-Code/Gestry</a>
</div>
