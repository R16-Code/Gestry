import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  DesktopBackdropGrid,
  FONT_MONO,
  FONT_SANS,
  SceneBadge,
  TopDynamicIsland,
} from '../components/NotchVisuals';

export const SceneTimerShelf: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 330 frames (11.0s):
  // 0..109: Alt+Shift+S Capture Area -> Drop Shelf 2.0 + Copy Ctrl+V
  // 110..214: Alt+Shift+O Windows Native OCR -> Clipboard History
  // 215..330: Pengingat Istirahat Mata (20-20-20 Custom) & Minum Air (60m)
  const isOcrPhase = frame >= 110 && frame < 215;
  const isWellnessPhase = frame >= 215;

  const fadeOut = interpolate(frame, [314, 330], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cropProgress = interpolate(frame, [10, 52], [0.25, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shelfSaved = frame >= 56 && frame < 110;

  const ocrScanProgress = interpolate(frame, [118, 158], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ocrCopied = frame >= 165 && frame < 215;

  const eyeBreakSec = Math.max(12, 20 - Math.floor(Math.max(0, frame - 222) / 14));
  const hydrationBeat = frame >= 278;

  const headline = isWellnessPhase
    ? hydrationBeat
      ? 'WAKTUNYA MINUM AIR PUTIH'
      : `ISTIRAHAT MATA · ${eyeBreakSec}d`
    : isOcrPhase
      ? ocrCopied
        ? 'TEKS OCR DISALIN KE CLIPBOARD'
        : 'OCR LAYAR OFFLINE...'
      : shelfSaved
        ? 'AREA TERSIMPAN + SIAP CTRL+V'
        : 'CAPTURE AREA LAYAR...';

  const notchRight = isWellnessPhase && !hydrationBeat ? (
    <span
      style={{
        padding: '4px 10px',
        borderRadius: 4,
        border: `1px solid ${COLORS.borderSubtle}`,
        backgroundColor: '#1E1E1B',
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 800,
        color: COLORS.ink,
      }}
    >
      Lewati
    </span>
  ) : (
    <span
      style={{
        padding: '4px 10px',
        borderRadius: 4,
        border: `1px solid ${COLORS.volt}`,
        backgroundColor: '#171712',
        fontFamily: FONT_MONO,
        fontSize: 12,
        fontWeight: 800,
        color: COLORS.volt,
      }}
    >
      {isWellnessPhase ? '60m' : isOcrPhase ? 'Alt+Shift+O' : 'Alt+Shift+S'}
    </span>
  );

  const phaseEnter = spring({
    frame: isWellnessPhase ? frame - 215 : isOcrPhase ? frame - 110 : frame,
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={
            isWellnessPhase
              ? 'reminder'
              : shelfSaved || ocrCopied
                ? 'happy'
                : 'idle'
          }
          width={620}
          scale={1.15}
          borderColor={isWellnessPhase || shelfSaved || ocrCopied ? COLORS.good : COLORS.volt}
          headlineColor={isWellnessPhase || shelfSaved || ocrCopied ? COLORS.good : COLORS.volt}
          dotColor={COLORS.good}
          rightControls={notchRight}
        />

        {/* Phase 1 & 2: Capture Area & Windows Native OCR */}
        {!isWellnessPhase && (
          <div
            style={{
              position: 'absolute',
              top: 150,
              left: 110,
              right: 110,
              bottom: 70,
              display: 'grid',
              gridTemplateColumns: '1.15fr 0.95fr',
              gap: 44,
              alignItems: 'center',
              opacity: phaseEnter,
            }}
          >
            {/* Left Stage: Interactive Screen Crop / OCR Region */}
            <div
              style={{
                height: 620,
                borderRadius: 10,
                border: `3px solid ${COLORS.chalk}`,
                backgroundColor: '#0E0E0C',
                boxShadow: '10px 10px 0px #000000',
                padding: 26,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: COLORS.volt }}>
                  {isOcrPhase ? 'WINDOWS.MEDIA.OCR · 100% OFFLINE' : 'CAPTURE AREA · SADAR DPI'}
                </span>
                <span style={{ padding: '4px 10px', borderRadius: 4, backgroundColor: COLORS.volt, color: '#0B0B0A', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 900 }}>
                  {isOcrPhase ? 'ALT + SHIFT + O' : 'ALT + SHIFT + S'}
                </span>
              </div>

              <div
                style={{
                  flex: 1,
                  margin: '16px 0',
                  borderRadius: 8,
                  border: `1.5px solid ${COLORS.borderMuted}`,
                  backgroundColor: '#141412',
                  position: 'relative',
                  padding: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {!isOcrPhase ? (
                  <>
                    <div
                      style={{
                        width: `${Math.round(cropProgress * 78)}%`,
                        height: `${Math.round(cropProgress * 66)}%`,
                        border: `3px dashed ${shelfSaved ? COLORS.good : COLORS.volt}`,
                        backgroundColor: shelfSaved ? 'rgba(57,255,136,0.08)' : 'rgba(212,255,0,0.08)',
                        borderRadius: 6,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 900, color: shelfSaved ? COLORS.good : COLORS.volt }}>
                        {shelfSaved ? '✓ CAPTURE_AREA.PNG' : 'TARIK KOTAK AREA'}
                      </span>
                      <span style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.muted }}>
                        {shelfSaved ? 'Masuk Shelf + Clipboard (Siap Ctrl+V)' : '960 × 540 px · Esc batal'}
                      </span>
                    </div>
                  </>
                ) : (
                  <div style={{ width: '88%', padding: 20, borderRadius: 8, border: `2.5px solid ${ocrCopied ? COLORS.good : COLORS.volt}`, backgroundColor: '#0B0B0A', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: ocrCopied ? COLORS.good : COLORS.volt, marginBottom: 8 }}>
                      {ocrCopied ? '✓ TEKS DIEKSTRAK KE CLIPBOARD HISTORY' : 'MEMINDAI TEKS GAMBAR...'}
                    </div>
                    <div style={{ fontFamily: FONT_MONO, fontSize: 17, color: COLORS.ink, lineHeight: 1.5 }}>
                      "Error TS2339: Property soundFeedback does not exist on type UserSettings."
                    </div>
                    {!ocrCopied && (
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: `${Math.round(ocrScanProgress * 100)}%`,
                          height: 4,
                          backgroundColor: COLORS.volt,
                          boxShadow: '0 0 12px #D4FF00',
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Shelf / Tools strip matching desktop UI */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 6, border: `1.5px solid ${COLORS.borderSubtle}`, backgroundColor: '#0B0B0A', fontFamily: FONT_MONO, fontSize: 13 }}>
                <span style={{ color: COLORS.muted }}>
                  {isOcrPhase ? 'CLIPBOARD HISTORY' : 'DROP SHELF 2.0'}
                </span>
                <span style={{ color: COLORS.good, fontWeight: 800 }}>
                  {isOcrPhase ? '✓ OCR TERSALIN · TANPA INTERNET' : '✓ TERSIMPAN + SIAP CTRL+V'}
                </span>
              </div>
            </div>

            {/* Right Editorial */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <SceneBadge step="04" title="CAPTURE AREA & OCR OFFLINE" />
              <h2 style={{ margin: 0, fontFamily: FONT_SANS, fontSize: 50, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.025em' }}>
                POTONG AREA LAYAR &amp; SALIN TEKS GAMBAR INSTAN.
              </h2>
              <p style={{ margin: 0, fontSize: 21, color: COLORS.muted, lineHeight: 1.45 }}>
                Tarik kotak area dengan <strong style={{ color: COLORS.ink }}>Alt+Shift+S</strong> langsung
                masuk Shelf &amp; siap <strong style={{ color: COLORS.ink }}>Ctrl+V</strong>, atau sorot teks apa saja via
                <strong style={{ color: COLORS.volt }}> Windows Native OCR</strong> (Alt+Shift+O) tanpa koneksi internet.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {['OCR Teks Layar', 'Capture Area', 'Screenshot Penuh'].map((btn) => (
                  <span
                    key={btn}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 6,
                      border: `2px solid ${COLORS.borderSubtle}`,
                      backgroundColor: COLORS.bgCard,
                      color: COLORS.ink,
                      fontSize: 14,
                      fontWeight: 800,
                    }}
                  >
                    {btn}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Phase 3: Custom Eye-Break (20-20-20) & Hydration Reminder UI */}
        {isWellnessPhase && (
          <div
            style={{
              position: 'absolute',
              top: 150,
              left: 110,
              right: 110,
              bottom: 70,
              display: 'grid',
              gridTemplateColumns: '0.95fr 1.15fr',
              gap: 44,
              alignItems: 'center',
              opacity: phaseEnter,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <SceneBadge step="04B" title="FOKUS & KESEHATAN CUSTOM" />
              <h2 style={{ margin: 0, fontFamily: FONT_SANS, fontSize: 50, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.025em' }}>
                ATUR SENDIRI JADWAL MATA &amp; MINUM AIR.
              </h2>
              <p style={{ margin: 0, fontSize: 21, color: COLORS.muted, lineHeight: 1.45 }}>
                Bisa atur bebas menit kerja (misal 30 mnt) &amp; detik istirahat mata, plus pengingat minum
                air (default 60 mnt). Hitungan otomatis berhenti saat kamu menjauh dari meja.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              {/* Card A: Istirahat Mata (20-20-20) matching SettingsView.tsx */}
              <div style={{ padding: 22, borderRadius: 10, border: `2.5px solid ${!hydrationBeat ? COLORS.good : COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, boxShadow: '8px 8px 0px #000000', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>Istirahat Mata</span>
                  <span style={{ padding: '4px 10px', borderRadius: 99, backgroundColor: '#10291B', border: `1px solid ${COLORS.good}`, color: COLORS.good, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800 }}>
                    AKTIF
                  </span>
                </div>
                <div style={{ fontSize: 13, color: COLORS.muted }}>
                  Tiap 20 menit menatap layar · Istirahat 20 detik
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                  {['15m', '20m', '30m', '45m', '60m'].map((m) => (
                    <span key={m} style={{ padding: '5px 8px', borderRadius: 5, border: `1px solid ${m === '20m' ? COLORS.volt : COLORS.borderSubtle}`, backgroundColor: m === '20m' ? COLORS.volt : '#0B0B0A', color: m === '20m' ? '#0B0B0A' : COLORS.muted }}>
                      {m}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                  {['15d', '20d', '30d', '60d'].map((s) => (
                    <span key={s} style={{ padding: '5px 8px', borderRadius: 5, border: `1px solid ${s === '20d' ? COLORS.good : COLORS.borderSubtle}`, backgroundColor: s === '20d' ? COLORS.good : '#0B0B0A', color: s === '20d' ? '#0B0B0A' : COLORS.muted }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card B: Pengingat Minum Air */}
              <div style={{ padding: 22, borderRadius: 10, border: `2.5px solid ${hydrationBeat ? COLORS.good : COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, boxShadow: '8px 8px 0px #000000', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 800 }}>Minum Air</span>
                  <span style={{ padding: '4px 10px', borderRadius: 99, backgroundColor: '#10291B', border: `1px solid ${COLORS.good}`, color: COLORS.good, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800 }}>
                    AKTIF
                  </span>
                </div>
                <div style={{ fontSize: 13, color: COLORS.muted }}>
                  Pengingat minum setiap 60 menit (custom 15–180 mnt)
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                  {['30m', '45m', '60m', '90m', '120m'].map((m) => (
                    <span key={m} style={{ padding: '5px 8px', borderRadius: 5, border: `1px solid ${m === '60m' ? COLORS.volt : COLORS.borderSubtle}`, backgroundColor: m === '60m' ? COLORS.volt : '#0B0B0A', color: m === '60m' ? '#0B0B0A' : COLORS.muted }}>
                      {m}
                    </span>
                  ))}
                </div>
                <div style={{ padding: '8px 10px', borderRadius: 6, border: `1px solid ${COLORS.borderMuted}`, backgroundColor: '#0B0B0A', fontSize: 12, color: COLORS.muted }}>
                  Toggle cepat juga tersedia di Dynamic Island → Timer → Sehat.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DesktopBackdropGrid>
  );
};
