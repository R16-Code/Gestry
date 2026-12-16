import { useEffect, useState } from 'react';
import {
  AppleIcon,
  CheckIcon,
  DownloadIcon,
  GestryLogoMark,
  PlayIcon,
  WindowsIcon,
} from './components/Icons';
import { RELEASE_CONFIG } from './config/release';

type PreviewScene = 'media' | 'timer' | 'hand' | 'charger' | 'peek';

const PREVIEW_SCENES: Record<
  PreviewScene,
  {
    label: string;
    pillText: string;
    border: string;
    text: string;
    eyeColor: string;
    eyeShape: 'arch' | 'block' | 'visor' | 'angry';
    caption: string;
    albumArt?: boolean;
  }
> = {
  media: {
    label: 'Media & Album Art',
    pillText: 'SPOTIFY · Tulus - Hati-Hati di Jalan',
    border: 'border-[#39FF88]',
    text: 'text-[#39FF88]',
    eyeColor: '#39FF88',
    eyeShape: 'arch',
    albumArt: true,
    caption:
      'Hover Dynamic Island untuk menampilkan Album Art mini, equalizer 3-bar, judul lengkap, dan kontrol Play/Pause/Next dari Spotify, YouTube, atau VLC.',
  },
  timer: {
    label: 'Timer Fokus',
    pillText: 'TIMER 14:52',
    border: 'border-[#D4FF00]',
    text: 'text-[#D4FF00]',
    eyeColor: '#D4FF00',
    eyeShape: 'block',
    caption:
      'Dynamic Island menampilkan hitung mundur timer kustom dan Pengingat Jam harian otomatis tepat waktu.',
  },
  hand: {
    label: 'Deteksi Tangan',
    pillText: 'MENDETEKSI GESTUR...',
    border: 'border-[#D4FF00]',
    text: 'text-[#D4FF00]',
    eyeColor: '#D4FF00',
    eyeShape: 'visor',
    caption:
      'Mata berubah ke mode visor #D4FF00 saat webcam lokal mendeteksi tangan untuk volume jepit atau menjalankan Mode Aktivitas.',
  },
  charger: {
    label: 'Status OS',
    pillText: 'CHARGER TERSAMBUNG · 85%',
    border: 'border-[#D4FF00]',
    text: 'text-[#D4FF00]',
    eyeColor: '#D4FF00',
    eyeShape: 'block',
    caption:
      '8 ekspresi mata adaptif bereaksi real-time saat colok/cabut charger, baterai rendah, Wi-Fi berubah, TWS Bluetooth, atau volume keyboard ditekan.',
  },
  peek: {
    label: 'Peek Guard',
    pillText: 'ADA ORANG MENGINTIP!',
    border: 'border-[#FF4D2E]',
    text: 'text-[#FF4D2E]',
    eyeColor: '#FFB800',
    eyeShape: 'angry',
    caption:
      'Melindungi layar dengan tirai pengaman otomatis saat kamera mendeteksi wajah kedua di belakangmu.',
  },
};

function PreviewNotchEyes({
  color,
  shape,
}: {
  color: string;
  shape: 'arch' | 'block' | 'visor' | 'angry';
}) {
  if (shape === 'arch') {
    return (
      <svg width="38" height="16" viewBox="0 0 84 36" fill="none" aria-hidden="true">
        <path d="M 14 25 V 15 C 14 8, 36 8, 36 15 V 25 Q 25 18 14 25 Z" fill={color} />
        <path d="M 48 25 V 15 C 48 8, 70 8, 70 15 V 25 Q 59 18 48 25 Z" fill={color} />
      </svg>
    );
  }
  if (shape === 'visor') {
    return (
      <svg width="38" height="16" viewBox="0 0 84 36" fill="none" aria-hidden="true">
        <rect x="13" y="13" width="24" height="10" rx="3" fill={color} />
        <rect x="47" y="13" width="24" height="10" rx="3" fill={color} />
      </svg>
    );
  }
  if (shape === 'angry') {
    return (
      <svg width="38" height="16" viewBox="0 0 84 36" fill="none" aria-hidden="true">
        <rect x="14" y="12" width="22" height="16" rx="4" fill={color} />
        <rect x="48" y="12" width="22" height="16" rx="4" fill={color} />
        <polygon points="12,5 38,13 38,17 12,9" fill="#FF4D2E" />
        <polygon points="72,5 46,13 46,17 72,9" fill="#FF4D2E" />
      </svg>
    );
  }
  return (
    <svg width="38" height="16" viewBox="0 0 84 36" fill="none" aria-hidden="true">
      <rect x="14" y="8" width="22" height="20" rx="5" fill={color} />
      <rect x="48" y="8" width="22" height="20" rx="5" fill={color} />
      <circle cx="19.5" cy="13" r="1.8" fill="#FFFFFF" />
      <circle cx="53.5" cy="13" r="1.8" fill="#FFFFFF" />
    </svg>
  );
}

export default function App() {
  const [scene, setScene] = useState<PreviewScene>('media');
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  const activeScene = PREVIEW_SCENES[scene];
  const hasDemoUpdates =
    RELEASE_CONFIG.demoVideoVersion !== RELEASE_CONFIG.version &&
    RELEASE_CONFIG.updatesSinceDemoVideo.length > 0;

  useEffect(() => {
    if (!showUpdateModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowUpdateModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showUpdateModal]);

  return (
    <div className="min-h-screen bg-[#0B0B0A] text-[#F5F2EB] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#272723] bg-[#0B0B0A]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <GestryLogoMark className="w-8 h-8" />
            <span className="text-lg font-extrabold tracking-tight">GESTRY</span>
          </a>

          <nav aria-label="Navigasi situs" className="hidden md:flex items-center gap-6 text-xs font-bold text-[#B5B0A4]">
            <a href="#demo" className="hover:text-[#D4FF00] transition-colors">
              Video Demo
            </a>
            <a href="#fitur" className="hover:text-[#D4FF00] transition-colors">
              Fitur Utama
            </a>
            <a href="#privasi" className="hover:text-[#D4FF00] transition-colors">
              Privasi Lokal
            </a>
            <a href="#unduh" className="hover:text-[#D4FF00] transition-colors">
              Unduh
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={RELEASE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="brutal-btn hidden sm:inline-flex items-center min-h-[38px] px-3.5 py-1.5 rounded-[4px] bg-[#141412] text-xs font-bold"
            >
              GitHub
            </a>
            <a
              href="#unduh"
              className="brutal-btn-accent inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-[4px] text-xs font-extrabold"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              <span>Unduh v{RELEASE_CONFIG.version}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] border border-[#383732] bg-[#141412] font-mono-num text-[11px] font-bold text-[#D4FF00]">
                <span>{RELEASE_CONFIG.releaseDateLabel.toUpperCase()}</span>
                <span>/</span>
                <span>WINDOWS X64</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
                DYNAMIC ISLAND &amp; KENDALI GESTUR UNTUK WINDOWS.
              </h1>

              <p className="text-sm sm:text-base text-[#B5B0A4] leading-relaxed max-w-xl">
                Gestry adalah aplikasi desktop ringan berdesain Dark Neo-Brutalism yang menghadirkan Dynamic Island 5-tab di layar Windows. Pantau Album Art &amp; media aktif saat hover, atur volume lewat jepitan jari, jalankan Mode Aktivitas &amp; Tools Harian, ngobrol dengan Asisten AI, dan lindungi layar lewat kamera 100% offline.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={RELEASE_CONFIG.windowsDownloadUrl}
                  download={RELEASE_CONFIG.windowsInstallerName}
                  className="brutal-btn-accent inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[4px] text-sm font-extrabold"
                >
                  <WindowsIcon className="w-4 h-4" />
                  <span>Unduh untuk Windows (.exe)</span>
                </a>
                <a
                  href="#demo"
                  className="brutal-btn inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[4px] bg-[#141412] text-sm font-bold"
                >
                  <PlayIcon className="w-3.5 h-3.5 text-[#D4FF00]" />
                  <span>Lihat Video Demo</span>
                </a>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs text-[#B5B0A4] font-mono-num">
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="w-3.5 h-3.5 text-[#39FF88]" />
                  Ukuran {RELEASE_CONFIG.windowsSizeLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="w-3.5 h-3.5 text-[#39FF88]" />
                  Kamera 100% Lokal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckIcon className="w-3.5 h-3.5 text-[#39FF88]" />
                  Open Source (Tauri v2)
                </span>
              </div>
            </div>

            {/* Product Notch Illustration Preview */}
            <div className="lg:col-span-6 space-y-3">
              <div className="brutal-box bg-[#0E0E0D] overflow-hidden">
                {/* Simulated Desktop Top Screen with Dynamic Island Notch */}
                <div className="relative h-64 sm:h-72 bg-[radial-gradient(circle_at_top,#1b1b17_0%,#0b0b0a_70%)] flex flex-col items-center justify-between pb-5 px-4">
                  <div
                    className={`w-[min(92%,320px)] rounded-t-none rounded-b-[14px] border-2 border-t-0 ${activeScene.border} bg-[#111110] px-3.5 py-2.5 shadow-[5px_5px_0px_#000000] transition-colors`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      {activeScene.albumArt && (
                        <span
                          aria-hidden="true"
                          className="w-5 h-5 rounded-[4px] border border-[#39FF88]/60 bg-gradient-to-br from-[#39FF88]/40 to-[#D4FF00]/30 shrink-0"
                        />
                      )}
                      <PreviewNotchEyes color={activeScene.eyeColor} shape={activeScene.eyeShape} />
                      <p className={`truncate font-mono-num text-[11px] font-bold flex-1 ${activeScene.text}`}>
                        {activeScene.pillText}
                      </p>
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{ backgroundColor: activeScene.eyeColor }}
                      />
                    </div>
                  </div>

                  {/* Mock Desktop Workspace Window Preview */}
                  <div className="w-full max-w-md rounded-[6px] border border-[#2C2C27] bg-[#141412]/90 p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#B5B0A4]">
                      <span>PRATINJAU STATUS NOTCH</span>
                      <span className={activeScene.text}>{activeScene.label.toUpperCase()}</span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#F5F2EB] leading-relaxed">
                      {activeScene.caption}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-[11px] text-[#B5B0A4]">PILIH STATE NOTCH:</span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(PREVIEW_SCENES) as PreviewScene[]).map((key) => {
                    const selected = scene === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setScene(key)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-[4px] border text-[11px] font-bold cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#F2EFE9] bg-[#D4FF00] text-[#0B0B0A]'
                            : 'border-[#2C2C27] bg-[#141412] text-[#B5B0A4] hover:text-[#F5F2EB]'
                        }`}
                      >
                        {PREVIEW_SCENES[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Concise Video Demo Showcase (#demo) */}
        <section id="demo" className="border-t border-[#272723] bg-[#0E0E0D] py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="font-mono-num text-xs font-bold text-[#D4FF00]">VIDEO DEMO RINGKAS</p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                LIHAT CARA KERJA GESTRY DI DESKTOP
              </h2>
            </div>

            <div className="max-w-4xl mx-auto brutal-box bg-[#0B0B0A] overflow-hidden">
              {RELEASE_CONFIG.demoVideoUrl ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full aspect-video bg-[#0B0B0A]"
                  src={RELEASE_CONFIG.demoVideoUrl}
                />
              ) : (
                <div className="aspect-video flex items-center justify-center p-8 text-xs text-[#B5B0A4]">
                  Video demo belum tersedia.
                </div>
              )}
            </div>

            {hasDemoUpdates && (
              <div className="max-w-4xl mx-auto rounded-[6px] border border-[#2C2C27] bg-[#121210] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-[4px] border border-[#FFB800]/50 bg-[#2B2109] text-[#FFB800]">
                    VIDEO v{RELEASE_CONFIG.demoVideoVersion}
                  </span>
                  <span className="text-[#B5B0A4]">
                    Video demo direkam sebelum rilis v{RELEASE_CONFIG.version}.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowUpdateModal(true)}
                  className="brutal-btn min-h-[34px] px-3.5 py-1.5 rounded-[4px] bg-[#181815] hover:border-[#D4FF00] hover:text-[#D4FF00] text-xs font-bold cursor-pointer shrink-0 transition-colors"
                >
                  Lihat Pembaruan v{RELEASE_CONFIG.version}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Asymmetric Bento + Architectural Feature Matrix (#fitur) */}
        <section id="fitur" className="border-t border-[#272723] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-mono-num text-xs font-bold text-[#D4FF00]">KEMAMPUAN INTI v{RELEASE_CONFIG.version}</p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  SATU NOTCH UNTUK SEMUA KONTROL HARIAN
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#B5B0A4] max-w-md">
                Setiap fitur bekerja langsung di latar belakang Windows tanpa jendela yang menutupi aktivitasmu.
              </p>
            </div>

            {/* Asymmetric Top Row (7 cols + 5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 brutal-box bg-[#10100E] p-6 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <span className="font-mono-num text-[11px] font-bold text-[#D4FF00]">
                    01 / DYNAMIC ISLAND 2.0
                  </span>
                  <h3 className="text-xl font-extrabold tracking-tight">
                    Hover Album Art, 5 Tab &amp; Ekspresi Mata OS
                  </h3>
                  <p className="text-xs sm:text-sm text-[#B5B0A4] leading-relaxed max-w-xl">
                    Kapsul Living Standby dengan 3 Gaya Mata (Neo Block, Soft Pill, Cyber Visor), quick actions saat hover, Shortcut Global Kustom (Alt+G, Alt+Shift+S, Alt+Shift+O, Alt+Shift+Q), Mode Auto-Senyap Fullscreen opsional, dan 5 Tema Aksen.
                  </p>
                </div>

                {/* Miniature Live Notch Stack Preview */}
                <div className="rounded-[6px] border border-[#2C2C27] bg-[#0B0B0A] p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-b-[10px] border border-t-0 border-[#39FF88] bg-[#111110] font-mono-num text-[11px] font-bold text-[#39FF88]">
                      SPOTIFY · Album Art
                    </span>
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-b-[10px] border border-t-0 border-[#D4FF00] bg-[#111110] font-mono-num text-[11px] font-bold text-[#D4FF00]">
                      TIMER 14:52
                    </span>
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-b-[10px] border border-t-0 border-[#FF4D2E] bg-[#111110] font-mono-num text-[11px] font-bold text-[#FF4D2E]">
                      PEEK ALERT
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 p-1 rounded-[4px] bg-[#141412] border border-[#272723] text-center font-mono-num text-[11px] font-bold">
                    <span className="py-1 rounded-[2px] bg-[#D4FF00] text-[#0B0B0A]">Utama</span>
                    <span className="py-1 text-[#B5B0A4]">Timer</span>
                    <span className="py-1 text-[#B5B0A4]">AI</span>
                    <span className="py-1 text-[#B5B0A4]">Shelf</span>
                    <span className="py-1 text-[#B5B0A4]">Tools</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 brutal-panel bg-[#10100E] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="font-mono-num text-[11px] font-bold text-[#39FF88]">
                    02 / VOLUME JEPIT &amp; GESTUR 1-4 JARI
                  </span>
                  <h3 className="text-xl font-extrabold tracking-tight">
                    Atur suara, media &amp; Mode Aktivitas dari udara
                  </h3>
                  <p className="text-xs text-[#B5B0A4] leading-relaxed">
                    Pasang gestur 1–4 jari ke media atau ke Mode Aktivitas buatanmu sendiri. Saat Kontrol Gestur dimatikan, volume jepit ikut terkunci — hanya gestur pembangun yang tetap aktif.
                  </p>
                </div>

                {/* Gesture Keybind Spec Rows */}
                <div className="divide-y divide-[#272723] border-y border-[#272723] text-xs">
                  <div className="py-2.5 space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span>Jepit Naik-Turun</span>
                      <span className="font-mono-num text-[#D4FF00]">VOLUME 74%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1E1E1B] rounded-[2px] overflow-hidden">
                      <div className="h-full w-[74%] bg-[#D4FF00]" />
                    </div>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[#B5B0A4]">1–4 Jari</span>
                    <span className="font-mono-num font-bold text-[#F5F2EB]">Jalankan Mode Aktivitas</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[#B5B0A4]">Master Switch Mati</span>
                    <span className="font-mono-num font-bold text-[#39FF88]">Hanya Toggle Gestur</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 4-Column Architectural Hairline Matrix */}
            <div className="border border-[#272723] rounded-[6px] bg-[#10100E] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#272723]">
              <div className="p-5 space-y-3">
                <span className="font-mono-num text-[11px] font-bold text-[#39FF88]">
                  03 / MONITOR 2×2, SMTC &amp; AUTO-START
                </span>
                <div className="flex flex-wrap gap-1.5 font-mono-num text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#10291B] text-[#39FF88] border border-[#39FF88]/40">
                    RAM · CPU
                  </span>
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#181815] text-[#F5F2EB] border border-[#2C2C27]">
                    ALBUM ART
                  </span>
                  <span className="px-2 py-0.5 rounded-[2px] bg-[#181815] text-[#F5F2EB] border border-[#2C2C27]">
                    TWS · WI-FI
                  </span>
                </div>
                <p className="text-xs text-[#B5B0A4] leading-relaxed">
                  Grid monitor 2×2 + Per-App Volume Mixer (ISimpleAudioVolume), Album Art SMTC, Adaptive Polling hemat baterai, Backup .json, dan Riwayat Aktivitas 14 Hari.
                </p>
              </div>

              <div className="p-5 space-y-3">
                <span className="font-mono-num text-[11px] font-bold text-[#D4FF00]">
                  04 / TIMER, PENGINGAT &amp; SHELF 2.0
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xl font-extrabold text-[#D4FF00]">25:00</span>
                  <div className="flex gap-1 font-mono-num text-[10px] font-bold text-[#B5B0A4]">
                    <span className="px-1.5 py-0.5 border border-[#2C2C27] bg-[#0B0B0A]">+10m</span>
                    <span className="px-1.5 py-0.5 border border-[#D4FF00] text-[#D4FF00] bg-[#0B0B0A]">CAPTURE</span>
                    <span className="px-1.5 py-0.5 border border-[#D4FF00] text-[#D4FF00] bg-[#0B0B0A]">COPY</span>
                  </div>
                </div>
                <p className="text-xs text-[#B5B0A4] leading-relaxed">
                  Timer Fokus, pengingat Istirahat Mata (20-20-20) &amp; Minum Air custom, serta Drop Shelf 2.0 dengan Screenshot Penuh, Capture Area interaktif, dan OCR Teks Layar offline.
                </p>
              </div>

              <div className="p-5 space-y-3">
                <span className="font-mono-num text-[11px] font-bold text-[#FFB800]">
                  05 / 5 TOOLS HARIAN &amp; PEEK GUARD
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#D4FF00] bg-[#1A1D0A] text-[#D4FF00]">
                    CLIPBOARD
                  </span>
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#39FF88]/50 bg-[#10291B] text-[#39FF88]">
                    COLOR PICKER
                  </span>
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#FF4D2E] bg-[#2E1510] text-[#FF4D2E]">
                    KEEP AWAKE
                  </span>
                </div>
                <p className="text-xs text-[#B5B0A4] leading-relaxed">
                  Mode Aktivitas, Auto-Yield Kamera saat Rapat (Zoom/Meet/Teams/OBS), Pin Jendela Always-on-Top (Alt+Shift+T), Peek Guard, serta 5 Tools Harian + Tanya AI Clipboard 1-klik.
                </p>
              </div>

              <div className="p-5 space-y-3">
                <span className="font-mono-num text-[11px] font-bold text-[#F5F2EB]">
                  06 / ASISTEN AI INTERAKTIF
                </span>
                <div className="flex flex-wrap gap-1.5 font-mono-num text-[10px] font-bold text-[#B5B0A4]">
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#2C2C27] bg-[#0B0B0A]">CHAT AI</span>
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#2C2C27] bg-[#0B0B0A]">CUACA</span>
                  <span className="px-2 py-0.5 rounded-[2px] border border-[#D4FF00]/50 text-[#D4FF00] bg-[#0B0B0A]">
                    KALKULATOR
                  </span>
                </div>
                <p className="text-xs text-[#B5B0A4] leading-relaxed">
                  Quick Command Palette lokal (0 ms · 0 token) di Alt+Shift+Q untuk buka app, timer 20, vol 50, pin, ocr, capture &amp; hitung cepat, plus chat AI (Gemini, Groq, OpenAI).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy & Architecture (#privasi) */}
        <section id="privasi" className="border-t border-[#272723] bg-[#0E0E0D] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-bold text-[#39FF88]">ARSITEKTUR &amp; PRIVASI</p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                KAMERA TIDAK PERNAH KELUAR DARI LAPTOPMU
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="brutal-panel p-5 space-y-2">
                <p className="font-mono-num text-xs font-bold text-[#39FF88]">01 / ZERO UPLOAD</p>
                <h3 className="text-base font-extrabold">Deteksi Wajah &amp; Tangan Offline</h3>
                <p className="text-xs sm:text-sm text-[#B5B0A4] leading-relaxed">
                  Semua pemrosesan MediaPipe berjalan lokal di perangkat. Tidak ada video yang direkam atau dikirim ke server mana pun.
                </p>
              </div>
              <div className="brutal-panel p-5 space-y-2">
                <p className="font-mono-num text-xs font-bold text-[#D4FF00]">02 / BYOK AI</p>
                <h3 className="text-base font-extrabold">API Key Milikmu Sendiri</h3>
                <p className="text-xs sm:text-sm text-[#B5B0A4] leading-relaxed">
                  Gunakan API Key gratis Google Gemini, Groq, OpenRouter, atau OpenAI secara langsung, atau tetap pakai parser perintah offline.
                </p>
              </div>
              <div className="brutal-panel p-5 space-y-2">
                <p className="font-mono-num text-xs font-bold text-[#FFB800]">03 / TAURI V2 + RUST</p>
                <h3 className="text-base font-extrabold">Installer Ringan {RELEASE_CONFIG.windowsSizeLabel}</h3>
                <p className="text-xs sm:text-sm text-[#B5B0A4] leading-relaxed">
                  Memakai WebView2 bawaan Windows, Code Splitting + Lazy MediaPipe, Adaptive Polling hemat baterai, dan cache COM/WinRT Rust yang ringan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Download Section (#unduh) */}
        <section id="unduh" className="border-t border-[#272723] py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl">
              <p className="font-mono-num text-xs font-bold text-[#D4FF00]">UNDUH APLIKASI</p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">
                PASANG GESTRY DI KOMPUTERMU
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-[#B5B0A4]">
                Pilih installer sesuai sistem operasi. Versi desktop mencakup Dynamic Island always-on-top, System Tray, dan sinkronisasi media Windows.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Windows Card */}
              <div className="brutal-box p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-extrabold">
                      <WindowsIcon className="w-5 h-5 text-[#D4FF00]" />
                      <span>Windows 10 / 11 (64-bit)</span>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-[2px] border border-[#39FF88] bg-[#10291B] text-[#39FF88]">
                      TERSEDIA
                    </span>
                  </div>

                  <div className="font-mono-num text-xs text-[#B5B0A4] space-y-1">
                    <p>Berkas: {RELEASE_CONFIG.windowsInstallerName}</p>
                    <p>Versi: v{RELEASE_CONFIG.version} Beta · Ukuran {RELEASE_CONFIG.windowsSizeLabel}</p>
                  </div>

                  <div className="rounded-[4px] border border-[#FFB800]/60 bg-[#2B2109]/50 p-3 text-xs text-[#F5F2EB] leading-relaxed">
                    <p className="font-bold text-[#FFB800]">Catatan Windows SmartScreen:</p>
                    <p className="mt-0.5 text-[#B5B0A4]">
                      Karena rilis open-source v{RELEASE_CONFIG.version} belum memakai sertifikat Code Signing berbayar, Windows dapat menampilkan peringatan awal. Klik <strong className="text-[#F5F2EB]">More info</strong> lalu pilih <strong className="text-[#F5F2EB]">Run anyway</strong> untuk melanjutkan instalasi.
                    </p>
                  </div>
                </div>

                <a
                  href={RELEASE_CONFIG.windowsDownloadUrl}
                  download={RELEASE_CONFIG.windowsInstallerName}
                  className="brutal-btn-accent w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[4px] text-sm font-extrabold"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>Unduh Installer Windows</span>
                </a>
              </div>

              {/* macOS Card */}
              <div className="brutal-panel p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-extrabold">
                      <AppleIcon className="w-5 h-5 text-[#B5B0A4]" />
                      <span>macOS (Apple Silicon &amp; Intel)</span>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-[2px] border border-[#383732] bg-[#0B0B0A] text-[#B5B0A4]">
                      SEGERA HADIR
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#B5B0A4] leading-relaxed">
                    Paket `.dmg` untuk macOS beserta integrasi Now Playing AppleScript / MediaRemote sedang dalam tahap penyiapan rilis berikutnya.
                  </p>
                </div>

                <button
                  type="button"
                  disabled
                  className="w-full min-h-[44px] px-5 py-2.5 rounded-[4px] border border-[#2C2C27] bg-[#0B0B0A] text-xs font-bold text-[#7F7B71] cursor-not-allowed"
                >
                  Build macOS Belum Tersedia
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#272723] bg-[#0E0E0D] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <GestryLogoMark className="w-7 h-7" />
            <div>
              <p className="text-sm font-extrabold tracking-tight">GESTRY</p>
              <p className="text-xs text-[#B5B0A4]">
                Open-source desktop companion &amp; living Dynamic Island.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#B5B0A4]">
            <a href="#fitur" className="hover:text-[#D4FF00]">
              Fitur
            </a>
            <a href="#demo" className="hover:text-[#D4FF00]">
              Demo
            </a>
            <a href="#unduh" className="hover:text-[#D4FF00]">
              Unduh Windows
            </a>
            <a
              href={RELEASE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#D4FF00]"
            >
              Source Code
            </a>
          </div>
        </div>
      </footer>

      {showUpdateModal && hasDemoUpdates && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-update-modal-title"
          onClick={() => setShowUpdateModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl brutal-box bg-[#121210] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#242420]">
              <div>
                <h3
                  id="demo-update-modal-title"
                  className="text-base font-extrabold tracking-tight text-[#F5F2EB]"
                >
                  Pembaruan Baru di v{RELEASE_CONFIG.version}
                </h3>
                <p className="text-xs text-[#B5B0A4] mt-0.5">
                  Fitur yang ditambahkan setelah video demo v{RELEASE_CONFIG.demoVideoVersion} dibuat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                aria-label="Tutup dialog pembaruan"
                className="w-8 h-8 rounded-[4px] border border-[#32322C] bg-[#0B0B0A] hover:border-[#F2EFE9] text-sm font-extrabold text-[#F5F2EB] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>

            <ul className="max-h-[58vh] overflow-y-auto space-y-2.5 pr-1 text-xs">
              {RELEASE_CONFIG.updatesSinceDemoVideo.map((item) => (
                <li
                  key={item.title}
                  className="rounded-[5px] border border-[#242420] bg-[#0B0B0A] p-3.5 space-y-1"
                >
                  <p className="font-bold text-[#F5F2EB]">{item.title}</p>
                  <p className="text-[11px] text-[#B5B0A4] leading-relaxed">{item.detail}</p>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-[#242420] flex flex-wrap items-center justify-between gap-3">
              <a
                href={`${RELEASE_CONFIG.githubRepoUrl}/releases/latest`}
                target="_blank"
                rel="noreferrer"
                className="font-mono-num text-xs font-bold text-[#D4FF00] hover:underline"
              >
                Changelog Lengkap di GitHub Releases
              </a>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="brutal-btn min-h-[34px] px-4 py-1.5 rounded-[4px] bg-[#181815] text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
