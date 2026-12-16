<div align="center">

<img src="src-tauri/icons/icon.png" alt="Gestry Logo" width="84" height="84" />

# Gestry

**Dynamic Island Always-On-Top, Kontrol Gestur Udara & Asisten Aktivitas Harian untuk Windows**

[![Version](https://img.shields.io/badge/version-0.5.0--beta-D4FF00?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0078D4?style=flat-square&labelColor=141412)](https://github.com/R16-Code/Gestry/releases/latest)
[![Stack](https://img.shields.io/badge/built%20with-Tauri%20v2%20%2B%20React%2019%20%2B%20Rust-39FF88?style=flat-square&labelColor=141412)](#tech-stack)
[![Privacy](https://img.shields.io/badge/camera-100%25%20local%20offline-FFB800?style=flat-square&labelColor=141412)](#privasi--keamanan)
[![License: MIT](https://img.shields.io/badge/license-MIT-F5F2EB?style=flat-square&labelColor=141412)](LICENSE)

[**Website Resmi**](https://gestry.vercel.app) · [**Unduh Windows (.exe)**](https://github.com/R16-Code/Gestry/releases/latest) · [**Tonton Demo**](#demo) · [**Laporkan Bug**](https://github.com/R16-Code/Gestry/issues)

</div>

---

**Gestry** adalah aplikasi pendamping desktop ringan (`2.49 MB`) bergaya **Dark Neo-Brutalist** yang menghadirkan **Dynamic Island 5-tab adaptif** di layar Windows Anda. Atur media dan **Volume Mixer per Aplikasi** langsung dari Island, kunci jendela aktif selalu di atas (**Pin Always-on-Top** `Alt+Shift+T`), jalankan **Quick Command Palette lokal (0 ms · 0 token)** via `Alt+Shift+Q`, telusuri **Riwayat Aktivitas 14 Hari** dengan filter kategori, gunakan **Auto-Yield Kamera saat Rapat** + **Mode Auto-Senyap Fullscreen** opsional, tangkap **Capture Area & Windows Native OCR**, nyalakan pengingat istirahat mata 20-20-20 & minum air, serta kelola file via drag-and-drop—dengan pemrosesan kamera & OCR **100% lokal** dan optimasi RAM + baterai.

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
| **Dynamic Island 2.0 (Living Standby)** | Kapsul *always-on-top* dengan **3 Gaya Mata (`Neo Block`, `Soft Pill`, `Cyber Visor`)**, quick actions saat hover (Kamera, Capture, AI), **Global Shortcut Kustom** (`Alt+G`, `Alt+Shift+S`, `Alt+Shift+O`, `Alt+Shift+Q`, `Alt+Shift+T`), **Mode Auto-Senyap Fullscreen** opsional, auto-collapse, Multi-Monitor, 5 Tema Aksen, dan **5 tab** (**Utama**, **Timer**, **AI**, **Shelf**, **Tools**). |
| **Mode Aktivitas, Auto-Yield & Pin Jendela** | Preset peluncur banyak aplikasi via `shell:AppsFolder`, **Pin Jendela Always-on-Top** (`Alt+Shift+T`), **Auto-Yield Kamera saat Rapat** (lepas kamera otomatis saat Zoom/Meet/Teams/OBS memakai webcam), **Riwayat Aktivitas 14 Hari & Filter Kategori**, dan **Backup/Restore `.json`**. |
| **Kontrol Gestur Udara** | Ditenagai **MediaPipe** lokal (*lazy-loaded* hanya saat kamera aktif): jepit ibu jari-telunjuk lalu naik-turunkan tangan untuk mengatur volume speaker Windows (*Core Audio*), plus pemetaan bebas telapak terbuka, geser kiri/kanan, dan pose `1–4` jari. |
| **Monitor 2×2, Mixer per Aplikasi & Hemat Daya** | **Grid monitor 2×2**, **Per-App Volume Mixer** native (`ISimpleAudioVolume` untuk atur volume & mute tiap aplikasi), Album Art SMTC, **Adaptive Polling + Rust COM Caching** untuk hemat CPU/RAM/baterai, Auto-Start Windows, dan **GitHub Release Update Checker**. |
| **Timer, 20-20-20, Minum & Watchdog** | Hitung mundur Timer Fokus, **Pengingat Istirahat Mata (20-20-20 custom)**, **Pengingat Minum Air custom**, **Pengingat Jam harian**, Focus Watchdog anti-distraksi, serta **Peek Guard** anti-intip. |
| **Drop Shelf 2.0, Capture Area & OCR** | Tarik file/foto/folder ke kapsul, tangkap **Screenshot Penuh** maupun **Capture Area** interaktif ke Shelf + `Ctrl+V`, serta **Windows Native OCR** offline (`Windows.Media.Ocr`) + 5 Tools Harian (*Layar: Keep Awake & Pin Jendela*). |
| **Command Palette & Asisten AI** | **Quick Command Palette lokal (0 ms · 0 token)** di tab AI (`Alt+Shift+Q`) untuk buka app/utilitas, Mode, Snippet, kalkulator live, serta aksi cepat (`timer`, `vol`, `mute`, `pin`, `ocr`, `capture`, `warna`, `mixer`, `awake`), plus chat AI (**Gemini**, **Groq**, **OpenRouter**, **OpenAI**) dengan **Tanya Clipboard 1-Klik** & 3 **Gaya Bicara**. |

> [!IMPORTANT]
> **Disclaimer Asisten AI & Spotify:** Untuk perintah Spotify, Gestry membuka aplikasi Spotify desktop atau mencari kueri lalu menekan sinyal Putar/Jeda OS—bukan memilih lagu spesifik di dalam UI Spotify via API akun berbayar. Untuk perintah multi-aplikasi, gunakan **Mode Aktivitas** atau nama aplikasi yang terpasang di Windows.

---

## Instalasi

### Rilis Biner (Windows 10 / 11 64-bit)

1. Unduh installer terbaru **`Gestry_0.5.0_x64-setup.exe`** (`2.49 MB`) dari halaman [**GitHub Releases**](https://github.com/R16-Code/Gestry/releases/latest) atau [**Website Gestry**](https://gestry.vercel.app/#unduh).
2. Jalankan installer dan ikuti panduan hingga selesai. Saat pertama kali dibuka, Gestry menyediakan **panduan cepat 3 langkah** untuk memilih posisi Dynamic Island dan preferensi awal.
3. Gunakan shortcut global kapan saja (`Alt + G` Island, `Alt + Shift + S` Capture Area, `Alt + Shift + O` OCR Layar, `Alt + Shift + Q` Command Palette & Quick AI, `Alt + Shift + T` Pin Jendela Always-on-Top — semuanya dapat dikustomisasi di Pengaturan), dan Gestry tetap siaga di **System Tray**.

<details>
<summary>Catatan Windows Defender SmartScreen</summary>

Karena rilis open-source `v0.5.0` saat ini belum menggunakan sertifikat *Code Signing* berbayar, Windows dapat menampilkan dialog *"Windows protected your PC"* pada peluncuran pertama. Klik **More info** lalu pilih **Run anyway** untuk melanjutkan, atau *build* langsung dari kode sumber menggunakan langkah di bawah.

</details>

---

## Privasi & Keamanan

- **100% Kamera Lokal:** Deteksi wajah dan tangan MediaPipe sepenuhnya berjalan di perangkat Anda; tidak ada frame video atau foto yang direkam maupun diunggah ke server mana pun.
- **API Key Tersimpan Lokal (BYOK):** Kunci AI bersifat opsional dan hanya disimpan secara lokal di komputer Anda.
- **Native Windows Integration:** Akses media (`Windows.Media.Control`), volume & **Per-App Volume Mixer** (`IAudioEndpointVolume`, `IAudioSessionManager2`, `ISimpleAudioVolume`), **Pin Jendela Always-on-Top** (`SetWindowPos`), perangkat audio/Wi-Fi, power/sleep (`SetThreadExecutionState`), piksel warna layar (`GetPixel`), clipboard `FileDropList`, dan peluncuran aplikasi (`shell:AppsFolder`) dijalankan secara native melalui backend Rust tanpa layanan latar eksternal.

---

## Tech Stack

- **Desktop Shell & Backend:** [Tauri v2](https://v2.tauri.app/) · Rust · `windows` crate (`Media_Control`, `Media_Ocr`, `Graphics_Imaging`, `Globalization`, `Networking_Connectivity`, `Win32_NetworkManagement_IpHelper`, `Win32_System_Power`, `Win32_System_SystemInformation`, `Win32_System_DataExchange`, `Win32_System_Memory`, `Win32_Graphics_Gdi`, `Win32_Media_Audio`, `SendInput`)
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
- Installer Windows (NSIS): `src-tauri/target/release/bundle/nsis/Gestry_0.5.0_x64-setup.exe`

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
