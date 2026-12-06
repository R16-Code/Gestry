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

export const SceneIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoPop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const dockProgress = interpolate(frame, [26, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dockEase = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const textIn = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 16, stiffness: 130 },
  });

  const fadeOut = interpolate(frame, [106, 120], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const gazeX = interpolate(frame, [48, 72, 95], [0, 0.85, -0.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const logoCenterY = interpolate(dockEase, [0, 1], [430, -140]);
  const logoOpacity = interpolate(dockProgress, [0.45, 0.9], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchScaleY = interpolate(dockEase, [0.3, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        {dockEase > 0.25 && (
          <TopDynamicIsland
            headline="SIAP MENEMANI"
            eyeMode="idle"
            gazeX={gazeX}
            width={520}
            scale={1.15 * notchScaleY}
            borderColor={COLORS.chalk}
            dotColor={COLORS.good}
          />
        )}

        {/* Center springing logo that rises into top notch */}
        {logoOpacity > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: logoCenterY,
              transform: `translate(-50%, 0) scale(${interpolate(logoPop, [0, 1], [0.5, 1.35])})`,
              opacity: logoOpacity,
            }}
          >
            <GestryLogoSvg size={148} />
          </div>
        )}

        {/* Main kinetic title */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 60,
            opacity: textIn,
            transform: `translateY(${interpolate(textIn, [0, 1], [28, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginBottom: 22 }}>
            <GestryLogoSvg size={72} />
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 22,
                fontWeight: 800,
                padding: '8px 16px',
                borderRadius: 6,
                border: `2px solid ${COLORS.volt}`,
                backgroundColor: COLORS.bgCard,
                color: COLORS.volt,
              }}
            >
              WINDOWS X64 · OPEN SOURCE
            </span>
          </div>

          <h1
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 132,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 0.95,
              color: COLORS.ink,
              textShadow: '8px 8px 0px #000000',
            }}
          >
            GESTRY
          </h1>

          <p
            style={{
              marginTop: 24,
              fontSize: 34,
              fontWeight: 700,
              color: COLORS.muted,
              letterSpacing: '-0.01em',
              textAlign: 'center',
            }}
          >
            Dynamic Island &amp; Kendali Gestur untuk Windows.
          </p>

          <div
            style={{
              display: 'flex',
              gap: 16,
              marginTop: 34,
              fontFamily: FONT_MONO,
              fontSize: 17,
              fontWeight: 700,
              color: COLORS.good,
            }}
          >
            {['KAMERA 100% LOKAL', 'SMTC MEDIA SYNC', 'TAURI V2 RINGAN'].map((tag) => (
              <span
                key={tag}
                style={{
                  padding: '9px 16px',
                  borderRadius: 6,
                  border: `2px solid ${COLORS.borderMuted}`,
                  backgroundColor: COLORS.bgCard,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
