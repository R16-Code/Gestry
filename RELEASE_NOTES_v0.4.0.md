# Gestry v0.4.0 (Beta)

Rilis **v0.4.0** menghadirkan kontrol layar & utilitas cepat khas *PowerToys / Spotlight* langsung di dalam Dynamic Island Windows, fitur kesehatan kerja yang bisa dikustomisasi, serta peningkatan besar pada efisiensi CPU dan interaksi Asisten AI.

---

## Fitur & Peningkatan Baru

### 1. Capture Area & Windows Native OCR (100% Offline)
- **Capture Area Bebas**: Pilih area layar secara interaktif (sadar DPI monitor), otomatis tersimpan ke **Shelf** sekaligus siap `Ctrl+V`.
- **OCR Teks Layar (`Windows.Media.Ocr`)**: Sorot teks dari gambar, video, atau PDF dan salin teksnya langsung ke Clipboard + Clipboard History secara offline.

### 2. Shortcut Global Cepat Kustom (Gaya Spotlight)
Tekan dari aplikasi Windows mana saja (dapat diubah atau dimatikan langsung di **Pengaturan → Tampilan & Island**):
- **Toggle Dynamic Island** (default `Alt + G`)
- **Capture Area ke Shelf** (default `Alt + Shift + S`)
- **OCR Teks Layar** (default `Alt + Shift + O`)
- **Quick AI Spotlight** (default `Alt + Space` — langsung membuka tab AI & fokus mengetik)

### 3. Kecepatan Jaringan & Pengingat Kesehatan Custom
- **Real-Time Network Speed (`↓ / ↑`)**: Kecepatan unduh/unggah tampil langsung di kartu **WI-FI** pada tab **Utama** Dynamic Island.
- **Istirahat Mata (20-20-20 Custom)**: Interval menatap layar (5–120 mnt) dan durasi istirahat (10–120 dtk) dapat diatur sesuai kenyamanan, lengkap dengan timer hitung mundur & tombol `Lewati` di Dynamic Island.
- **Pengingat Minum Air**: Default 60 menit (dapat diatur 15–180 mnt). Kedua pengingat otomatis menjeda hitungan saat kamera mendeteksi kamu menjauh dari meja.

### 4. Asisten AI Lebih Interaktif & Hemat Token
- **Tanya Clipboard / OCR 1 Klik**: Tombol **Sisipkan Clipboard** dan **OCR Layar → AI** dilengkapi chip instan (**Jelaskan**, **Terjemahkan ID**, **Rangkum**, **Perbaiki / Solusi**).
- **Pilih Gaya Bicara**: **Santai**, **Ringkas**, atau **Profesional**, serta perbaikan deteksi cuaca agar obrolan santai (misalnya menyebut kata *"hujan"*) tidak salah cegat.
- **Peluncur Utilitas Sistem Windows**: Kini bisa langsung menyuruh AI membuka **Task Manager**, **Windows Settings**, **Control Panel**, **Paint**, **Snipping Tool**, **CMD**, **PowerShell**, **Device Manager**, dll. secara aman lewat Shell Windows.

### 5. Kustomisasi, Manajemen Data & Efisiensi CPU
- **3 Gaya Mata Kontras + Live Preview**: **Neo Block**, **Soft Pill**, dan **Cyber Visor**.
- **Dashboard & Pengaturan Lebih Rapi**: Menu sidebar baru **Riwayat**, **Pengaturan** dibagi menjadi 4 tab seimbang (**Tampilan & Island**, **Fokus & Kesehatan**, **Kamera & Privasi**, **Sistem & Data**), indikator monitor tunggal disederhanakan, dan **Backup/Restore `.json`**.
- **Optimasi CPU WebView2**: Adaptive FPS vision, penghentian loop saat Dashboard/tab tersembunyi, IPC diffing, dan CSS bebas repaint saat standby.

---

## Privasi & Keamanan (100% Lokal)
- Pemrosesan kamera (MediaPipe), OCR layar (`Windows.Media.Ocr`), pemindaian Start Menu & peluncuran utilitas Windows berjalan sepenuhnya lokal di laptop masing-masing pengguna tanpa mengunggah daftar aplikasi atau frame kamera.
- AI bersifat opsional (*BYOK — Bring Your Own Key*), dan hanya teks obrolan yang dikirim langsung dari perangkat pengguna ke API pilihan mereka.

---

## Unduh & Instalasi (Windows 10 / 11 x64)
1. Unduh installer **`Gestry_0.4.0_x64-setup.exe`**.
2. Jalankan installer. Jika muncul dialog *Windows Defender SmartScreen* karena belum memiliki *Code Signing* berbayar, klik **More info → Run anyway**.
