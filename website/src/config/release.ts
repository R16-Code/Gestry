export const RELEASE_CONFIG = {
  version: '0.5.0' as string,
  releaseDateLabel: 'Rilis v0.5.0 (Beta)',
  windowsInstallerName: 'Gestry_0.5.0_x64-setup.exe',
  windowsSizeLabel: '2.49 MB',
  windowsDownloadUrl: '/downloads/Gestry_0.5.0_x64-setup.exe',
  githubRepoUrl: 'https://github.com/R16-Code/Gestry',
  // Video demo Remotion 1080p ditempatkan di website/public/demo.mp4
  demoVideoUrl: '/demo.mp4',
  // Ubah demoVideoVersion agar sama dengan version jika demo.mp4 sudah dirender ulang untuk versi terbaru;
  // panel "Pembaruan Baru" di bawah video otomatis hilang saat keduanya sama.
  demoVideoVersion: '0.4.0' as string,
  updatesSinceDemoVideo: [
    {
      title: 'Per-App Volume Mixer',
      detail:
        'Atur volume dan mute tiap aplikasi secara terpisah lewat tombol MIX di Dynamic Island atau Dashboard.',
    },
    {
      title: 'Pin Jendela Always-on-Top (Alt+Shift+T)',
      detail:
        'Kunci atau lepas jendela Windows aktif agar selalu berada di paling atas saat bekerja.',
    },
    {
      title: 'Quick Command Palette Lokal (Alt+Shift+Q)',
      detail:
        'Peluncur 0 ms tanpa token AI untuk buka aplikasi/utilitas, timer 20, vol 50, pin, ocr, capture, dan hitung cepat.',
    },
    {
      title: 'Auto-Yield Kamera & Mode Auto-Senyap Fullscreen',
      detail:
        'Otomatis melepas webcam saat rapat (Zoom/Meet/Teams/OBS) serta opsi senyap otomatis saat layar penuh.',
    },
    {
      title: 'Riwayat 14 Hari, Tanya AI Clipboard & Hemat Daya',
      detail:
        'Filter riwayat 14 hari, 1-klik Tanya AI dari clipboard, serta optimasi RAM & baterai (Code Splitting, Lazy MediaPipe, Adaptive Polling).',
    },
  ] as readonly { title: string; detail: string }[],
} as const;
