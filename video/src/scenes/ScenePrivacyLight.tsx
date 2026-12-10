import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  DesktopBackdropGrid,
  FONT_MONO,
  SceneBadge,
  TopDynamicIsland,
} from '../components/NotchVisuals';

export const ScenePrivacyLight: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 270 frames (9.0s):
  // 0..124: Peek Guard 2-face local detector + curtain
  // 125..270: v0.4.0 Privacy, WebView2 CPU optimization, 4-Tab Settings, Riwayat & Backup .json
  const isArchitecturePhase = frame >= 125;
  const peekDetected = frame >= 16 && frame < 125;
  const curtainOpen = frame >= 32 && frame < 125;

  const curtainAlpha = curtainOpen
    ? interpolate(frame, [32, 44, 112, 125], [0, 0.96, 0.96, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  const modeStrength = isArchitecturePhase
    ? spring({ frame: frame - 125, fps, config: { damping: 18, stiffness: 120 } })
    : 0;

  const fadeOut = interpolate(frame, [254, 270], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchHeadline = isArchitecturePhase
    ? '100% LOKAL · HEMAT CPU & BACKUP .JSON'
    : peekDetected
      ? 'ADA ORANG MENGINTIP!'
      : 'PEEK GUARD AKTIF';

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={notchHeadline}
          eyeMode={isArchitecturePhase ? 'happy' : peekDetected ? 'peek' : 'idle'}
          gazeX={peekDetected ? 1 : 0}
          width={580}
          scale={1.15}
          borderColor={isArchitecturePhase ? COLORS.good : peekDetected ? COLORS.danger : COLORS.warn}
          headlineColor={isArchitecturePhase ? COLORS.good : peekDetected ? COLORS.danger : COLORS.ink}
          dotColor={isArchitecturePhase ? COLORS.good : peekDetected ? COLORS.danger : COLORS.warn}
        />

        {!isArchitecturePhase && (
          <div
            style={{
              position: 'absolute',
              top: 150,
              left: 110,
              right: 110,
              bottom: 90,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 44,
              alignItems: 'center',
            }}
          >
            <div
              style={{
                height: 520,
                borderRadius: 10,
                border: `3px solid ${peekDetected ? COLORS.danger : COLORS.chalk}`,
                backgroundColor: '#0E0E0D',
                boxShadow: '8px 8px 0px #000000',
                padding: 28,
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800 }}>
                <span style={{ color: COLORS.muted }}>RADAR KAMERA LOKAL</span>
                <span style={{ color: peekDetected ? COLORS.danger : COLORS.good }}>
                  WAJAH: {peekDetected ? '2' : '1'}
                </span>
              </div>

              <div style={{ position: 'absolute', left: 70, top: 130, width: 190, height: 230, border: `3px solid ${COLORS.good}` }}>
                <div style={{ position: 'absolute', top: -26, left: -3, padding: '2px 8px', backgroundColor: COLORS.good, color: '#0B0B0A', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 900 }}>
                  UTAMA
                </div>
              </div>

              {peekDetected && (
                <div style={{ position: 'absolute', right: 70, top: 100, width: 170, height: 205, border: `4px solid ${COLORS.danger}` }}>
                  <div style={{ position: 'absolute', top: -28, left: -4, padding: '2px 8px', backgroundColor: COLORS.danger, color: '#0B0B0A', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 900 }}>
                    PENGINTIP
                  </div>
                </div>
              )}
            </div>

            <div>
              <SceneBadge step="06" title="PEEK GUARD ANTI-INTIP" />
              <h2 style={{ marginTop: 22, marginBottom: 14, fontSize: 54, fontWeight: 900, lineHeight: 1.05 }}>
                OTOMATIS TUTUP LAYAR SAAT ADA YANG MENGINTIP.
              </h2>
              <p style={{ margin: 0, fontSize: 22, color: COLORS.muted, lineHeight: 1.45 }}>
                Begitu kamera lokal mendeteksi wajah kedua di belakangmu, tirai privasi instan
                melindungi konten sensitif di layar laptop.
              </p>
            </div>
          </div>
        )}

        {curtainAlpha > 0.02 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 25,
              backgroundColor: `rgba(11, 11, 10, ${curtainAlpha})`,
              backdropFilter: 'blur(12px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              opacity: curtainAlpha,
            }}
          >
            <div style={{ padding: '10px 20px', borderRadius: 6, border: `2px solid ${COLORS.danger}`, backgroundColor: '#2E1510', color: COLORS.danger, fontFamily: FONT_MONO, fontSize: 20, fontWeight: 900 }}>
              PEEK GUARD AKTIF · TERDETEKSI 2 WAJAH
            </div>
            <div style={{ fontSize: 64, fontWeight: 900, letterSpacing: '-0.03em' }}>
              LAYAR DILINDUNGI
            </div>
          </div>
        )}

        {isArchitecturePhase && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 120px',
              textAlign: 'center',
              opacity: modeStrength,
              transform: `translateY(${interpolate(modeStrength, [0, 1], [18, 0])}px)`,
            }}
          >
            <SceneBadge step="06" title="100% LOKAL, HEMAT CPU & TERSTRUKTUR" />
            <h2 style={{ marginTop: 24, marginBottom: 14, fontSize: 56, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.025em' }}>
              RINGAN DI LATAR BELAKANG, TANPA SERVER PELACAK.
            </h2>
            <p style={{ margin: 0, fontSize: 22, color: COLORS.muted, maxWidth: 960, lineHeight: 1.45 }}>
              Tanpa login akun, tanpa unggah video atau daftar aplikasi—dilengkapi Dashboard 4-tab
              Pengaturan, menu Riwayat, dan Backup `.json`.
            </p>
            <div
              style={{
                marginTop: 32,
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 16,
                width: '100%',
                maxWidth: 1280,
              }}
            >
              {[
                { label: '01 · KAMERA & OCR LOKAL', detail: 'Zero Upload MediaPipe & WinRT OCR', color: COLORS.good },
                { label: '02 · HEMAT CPU WEBVIEW2', detail: 'Adaptive FPS + Standby Zero-Repaint', color: COLORS.volt },
                { label: '03 · 4 TAB + RIWAYAT', detail: 'Pengaturan Rapi & Log Aktivitas Harian', color: COLORS.ink },
                { label: '04 · BACKUP .JSON', detail: 'Export & Import Mode dan Preferensi', color: COLORS.good },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '20px 18px',
                    borderRadius: 8,
                    border: `2px solid ${COLORS.borderSubtle}`,
                    backgroundColor: COLORS.bgCard,
                    boxShadow: '6px 6px 0px #000000',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: item.color }}>
                    {item.label}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 16, fontWeight: 700, color: COLORS.ink, lineHeight: 1.35 }}>
                    {item.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DesktopBackdropGrid>
  );
};
