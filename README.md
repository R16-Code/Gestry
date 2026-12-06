# Gestry

**Dark Neo-Brutalist Daily Activity Companion & Always-On-Top Dynamic Island** for Windows. Built with local webcam vision (MediaPipe), native Windows media & audio integration (SMTC + Core Audio via Tauri v2), and optional BYOK AI assistance.

> 100% local camera processing. No frames leave your device, no mandatory cloud account, and no Spotify login required.

## Core Features

- **Always-On-Top Dynamic Island (Hardware Notch Style)**: Pinned flush at the top edge of your screen across all apps (`y = 0`). Automatically adapts to what you are doing — active media (`Spotify`, `Chrome`, `YouTube`, `Netflix`, `VLC`), live **Focus Timer** countdown, AI activity, or idle status — and expands into a compact 4-tab drawer (**Utama**, **Timer**, **AI**, **Shelf**) with zero scrollbar.
- **Native Windows Media & Volume Sync (Tauri + Rust)**:
  - **Windows SMTC (`Windows.Media.Control`)**: Automatically detects the currently playing app/track title and controls Play/Pause/Next/Previous globally.
  - **Windows Core Audio (`IAudioEndpointVolume`)**: Smooth Pinch-and-Drag hand gesture controls real system speaker volume.
- **Custom Air Gestures (1–4 Fingers & Swipes)**: Assign Play/Pause, Next/Previous, OS page scroll, Peek Guard, Ring Light, Timer, or **Camera On/Off** to Open Palm, Left/Right Swipes, and 1–4 Finger gestures.
- **Custom Focus Timer**: Set any minute duration (`1–180`), use quick presets (`5m`, `15m`, `25m`, `45m`), Save, Start/Pause, Reset, or End directly from the Dashboard or Dynamic Island.
- **Peek Guard & Auto-Pause**: Multi-face local detection alerts and shields your screen when someone peeks behind you, and pauses media automatically when you step away.
- **Daily AI Assistant (BYOK + Offline Intent Fallback)**: Supports **Google Gemini**, **Groq**, **OpenRouter**, or **OpenAI** using your own local API key, or built-in offline Indonesian/English command parsing.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite 6
- **Computer Vision**: `@mediapipe/tasks-vision` (`FaceDetector` + `HandLandmarker`)
- **Desktop Runtime**: Tauri v2 (Rust), `windows` crate (`Media_Control`, `Win32_Media_Audio`, `SendInput`)

## Development & Build

### Prerequisites (Windows)
- Node.js 20+
- Rust toolchain (`stable-x86_64-pc-windows-msvc`) + Visual Studio C++ Build Tools + WebView2 Runtime

### Commands

```bash
# Install frontend dependencies
npm install

# Run web preview
npm run dev

# Run full desktop app in dev mode (with Tauri hot-reload)
npm run desktop:dev

# Typecheck and build Windows executable + NSIS installer
npm run typecheck
npm run desktop:build
```

Build outputs:
- Standalone executable: `src-tauri/target/release/gestry.exe`
- Windows installer (NSIS): `src-tauri/target/release/bundle/nsis/Gestry_0.1.0_x64-setup.exe`

## Windows SmartScreen Note

Because open-source releases of Gestry are currently unsigned (no commercial EV Code Signing certificate), Windows Defender SmartScreen may show an *"Unknown publisher"* warning on the first launch of `Gestry_0.1.0_x64-setup.exe`. Click **More info** → **Run anyway** to proceed, or build directly from source using `npm run desktop:build`.
