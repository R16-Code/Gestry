import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  COLORS,
  DesktopBackdropGrid,
  FONT_MONO,
  FONT_SANS,
  GestryLogoSvg,
  TopDynamicIsland,
} from '../components/NotchVisuals';

export const SceneClosing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const mainIn = spring({ frame, fps, config: { damping: 16, stiffness: 135 } });
  const ctaIn = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  const fadeOut = interpolate(frame, [192, 210], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const advantages = [
    { label: '100% Kamera & OCR Lokal', delay: 8 },
    { label: 'AI Spotlight + Global Shortcuts', delay: 17 },
    { label: 'Ringan 2.44 MB (Tauri v2)', delay: 26 },
  ];

  const closingStyle = frame >= 105 ? 'pill' : 'visor';

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline="SIAP MENEMANI"
          eyeMode="idle"
          eyeStyle={closingStyle}
          width={520}
          scale={1.15}
          borderColor={COLORS.volt}
          dotColor={COLORS.good}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 50,
            opacity: mainIn,
          }}
        >
          <div style={{ display: 'flex', gap: 18, marginBottom: 42 }}>
            {advantages.map((item) => {
              const p = spring({
                frame: Math.max(0, frame - item.delay),
                fps,
                config: { damping: 15, stiffness: 150 },
              });
              return (
                <div
                  key={item.label}
                  style={{
                    padding: '12px 22px',
                    borderRadius: 8,
                    border: `2px solid ${COLORS.borderSubtle}`,
                    backgroundColor: COLORS.bgCard,
                    boxShadow: '5px 5px 0px #000000',
                    fontFamily: FONT_MONO,
                    fontSize: 18,
                    fontWeight: 800,
                    color: COLORS.good,
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [18, 0])}px)`,
                  }}
                >
                  {item.label}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginBottom: 24 }}>
            <GestryLogoSvg size={112} />
            <div>
              <h2
                style={{
                  margin: 0,
                  fontFamily: FONT_SANS,
                  fontSize: 102,
                  fontWeight: 900,
                  letterSpacing: '-0.04em',
                  lineHeight: 0.95,
                  textShadow: '6px 6px 0px #000000',
                }}
              >
                GESTRY
              </h2>
              <p style={{ margin: '10px 0 0', fontSize: 25, color: COLORS.muted, fontWeight: 700 }}>
                Teman layar pintar, ekspresif, dan menjaga privasi di Windows.
              </p>
            </div>
          </div>

          <div
            style={{
              marginTop: 26,
              padding: '22px 44px',
              borderRadius: 8,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.volt,
              color: '#0B0B0A',
              boxShadow: '8px 8px 0px #000000',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              opacity: ctaIn,
              transform: `scale(${interpolate(ctaIn, [0, 1], [0.9, 1])})`,
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 900, letterSpacing: '-0.01em' }}>
              UNDUH GRATIS UNTUK WINDOWS
            </span>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: 4,
                backgroundColor: '#0B0B0A',
                color: COLORS.volt,
                fontFamily: FONT_MONO,
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              v0.4.0 (BETA) · OPEN SOURCE
            </span>
          </div>

          <div
            style={{
              marginTop: 20,
              fontFamily: FONT_MONO,
              fontSize: 20,
              fontWeight: 800,
              color: COLORS.volt,
              letterSpacing: '0.04em',
              opacity: ctaIn,
            }}
          >
            gestry.vercel.app
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
