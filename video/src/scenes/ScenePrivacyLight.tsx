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

  const isArchitecturePhase = frame >= 135;
  const peekDetected = frame >= 18 && frame < 135;
  const curtainOpen = frame >= 34 && frame < 135;

  const curtainAlpha = curtainOpen
    ? interpolate(frame, [34, 46, 122, 135], [0, 0.96, 0.96, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  const modeStrength = isArchitecturePhase
    ? spring({ frame: frame - 135, fps, config: { damping: 18, stiffness: 120 } })
    : 0;

  const fadeOut = interpolate(frame, [224, 240], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchHeadline = isArchitecturePhase
    ? '100% LOKAL · ONBOARDING SIAP'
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

              <div
                style={{
                  position: 'absolute',
                  left: 70,
                  top: 130,
                  width: 190,
                  height: 230,
                  border: `3px solid ${COLORS.good}`,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: -26,
                    left: -3,
                    padding: '2px 8px',
                    backgroundColor: COLORS.good,
                    color: '#0B0B0A',
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 900,
                  }}
                >
                  UTAMA
                </div>
              </div>

              {peekDetected && (
                <div
                  style={{
                    position: 'absolute',
                    right: 70,
                    top: 100,
                    width: 170,
                    height: 205,
                    border: `4px solid ${COLORS.danger}`,
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: -28,
                      left: -4,
                      padding: '2px 8px',
                      backgroundColor: COLORS.danger,
                      color: '#0B0B0A',
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    PENGINTIP
                  </div>
                </div>
              )}
            </div>

            <div>
              <SceneBadge step="06" title="PEEK GUARD ANTI-INTIP" />
              <h2
                style={{
                  marginTop: 22,
                  marginBottom: 14,
                  fontSize: 54,
                  fontWeight: 900,
                  lineHeight: 1.05,
                }}
              >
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
            <div
              style={{
                padding: '10px 20px',
                borderRadius: 6,
                border: `2px solid ${COLORS.danger}`,
                backgroundColor: '#2E1510',
                color: COLORS.danger,
                fontFamily: FONT_MONO,
                fontSize: 20,
                fontWeight: 900,
              }}
            >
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
              padding: '0 130px',
              textAlign: 'center',
              opacity: modeStrength,
              transform: `translateY(${interpolate(modeStrength, [0, 1], [18, 0])}px)`,
            }}
          >
            <SceneBadge step="06" title="PRIVASI TOTAL & SIAP HARIAN" />
            <h2
              style={{
                marginTop: 24,
                marginBottom: 14,
                fontSize: 58,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}
            >
              KAMERA TIDAK PERNAH KELUAR DARI LAPTOP.
            </h2>
            <p style={{ margin: 0, fontSize: 23, color: COLORS.muted, maxWidth: 920, lineHeight: 1.45 }}>
              Pemrosesan MediaPipe berjalan 100% lokal—lengkap dengan Onboarding 3 langkah,
              Single-Instance protection, dan Auto-Start di System Tray Windows.
            </p>
            <div
              style={{
                marginTop: 32,
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 18,
                width: '100%',
                maxWidth: 1140,
              }}
            >
              {[
                { label: '01 · ZERO UPLOAD', detail: 'Deteksi Wajah & Tangan Offline', color: COLORS.good },
                { label: '02 · SINGLE-INSTANCE', detail: 'Fokus Otomatis + Tray Stabil', color: COLORS.volt },
                { label: '03 · ONBOARDING 3 LANGKAH', detail: 'Siap Pakai Kurang dari 1 Menit', color: COLORS.ink },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '20px 22px',
                    borderRadius: 8,
                    border: `2px solid ${COLORS.borderSubtle}`,
                    backgroundColor: COLORS.bgCard,
                    boxShadow: '6px 6px 0px #000000',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: item.color }}>
                    {item.label}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 18, fontWeight: 700, color: COLORS.ink }}>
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
