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

export const ScenePrivacyLight: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isLightPhase = frame >= 76;
  const peekDetected = frame >= 18 && frame < 76;
  const curtainOpen = frame >= 24 && frame < 76;

  const curtainAlpha = curtainOpen
    ? interpolate(frame, [24, 34, 68, 76], [0, 0.96, 0.96, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  const lightStrength = isLightPhase
    ? spring({ frame: frame - 76, fps, config: { damping: 18, stiffness: 120 } })
    : 0;

  const fadeOut = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchHeadline = isLightPhase
    ? 'LAMPU LAYAR AKTIF'
    : peekDetected
      ? 'ADA ORANG MENGINTIP!'
      : 'PEEK GUARD AKTIF';

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={notchHeadline}
          eyeMode={isLightPhase ? 'idle' : peekDetected ? 'peek' : 'idle'}
          gazeX={peekDetected ? 1 : 0}
          width={560}
          scale={1.15}
          borderColor={isLightPhase ? COLORS.volt : peekDetected ? COLORS.danger : COLORS.warn}
          headlineColor={isLightPhase ? COLORS.volt : peekDetected ? COLORS.danger : COLORS.ink}
          dotColor={isLightPhase ? COLORS.volt : peekDetected ? COLORS.danger : COLORS.warn}
        />

        {/* Warm Screen Light Overlay Glow (Part B) */}
        {lightStrength > 0.02 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 30,
              boxShadow: `inset 0 0 0 ${Math.round(36 * lightStrength)}px rgba(255, 243, 222, 0.92), inset 0 0 130px ${Math.round(62 * lightStrength)}px rgba(255, 232, 188, 0.85)`,
            }}
          />
        )}

        {/* Peek Guard Radar + Curtain (Part A) */}
        {!isLightPhase && (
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

              {/* Face 1 (Main) */}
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

              {/* Face 2 (Intruder) */}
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
              <SceneBadge step="04" title="PEEK GUARD ANTI-INTIP" />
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

        {/* Privacy Curtain Overlay */}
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

        {/* Part B: Lampu Layar */}
        {isLightPhase && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 180px',
              textAlign: 'center',
              opacity: lightStrength,
            }}
          >
            <SceneBadge step="04" title="LAMPU LAYAR TEMBUS KLIK" />
            <h2
              style={{
                marginTop: 26,
                marginBottom: 16,
                fontSize: 64,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}
            >
              CAHAYA HANGAT DI TEPI LAYAR UNTUK VIDEO CALL.
            </h2>
            <p style={{ margin: 0, fontSize: 24, color: COLORS.muted, maxWidth: 880, lineHeight: 1.45 }}>
              Berpendar merata di keempat sisi monitor penuh tanpa menghalangi klik mouse. Pilih
              warna Hangat atau Putih serta atur kecerahannya kapan saja.
            </p>
            <div
              style={{
                marginTop: 30,
                display: 'flex',
                gap: 14,
                fontFamily: FONT_MONO,
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              <span
                style={{
                  padding: '10px 18px',
                  borderRadius: 6,
                  backgroundColor: COLORS.volt,
                  color: '#0B0B0A',
                  border: `2px solid ${COLORS.chalk}`,
                }}
              >
                TONE: HANGAT #FFF3DE
              </span>
              <span
                style={{
                  padding: '10px 18px',
                  borderRadius: 6,
                  backgroundColor: COLORS.bgCard,
                  color: COLORS.good,
                  border: `2px solid ${COLORS.borderSubtle}`,
                }}
              >
                TEMBUS KLIK · KECERAHAN 85%
              </span>
            </div>
          </div>
        )}
      </div>
    </DesktopBackdropGrid>
  );
};
