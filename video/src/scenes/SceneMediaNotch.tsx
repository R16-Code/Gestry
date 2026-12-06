import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  AnimatedCursor,
  COLORS,
  DesktopBackdropGrid,
  FONT_MONO,
  FONT_SANS,
  SceneBadge,
  TopDynamicIsland,
} from '../components/NotchVisuals';

export const SceneMediaNotch: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });

  // Phases across 270 frames (9.0s):
  // 0..34: collapsed pill ("SPOTIFY")
  // 35..114: hover expand pill -> Album Art + full song title + quick Play/Pause/Next
  // 115..254: clicked open -> 5-tab drawer (Utama | Timer | AI | Shelf | Tools) + 44x44 Album Art + status strip
  // 255..270: fade out
  const isHovered = frame >= 36 && frame < 116;
  const isDrawerOpen = frame >= 116;
  const isClickingNotch = frame >= 111 && frame <= 118;

  const progress = interpolate(frame, [0, 270], [32, 68], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cursorX = interpolate(frame, [16, 42, 114, 155, 220], [1260, 960, 960, 1140, 1280], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [16, 42, 114, 155, 220], [360, 44, 44, 120, 380], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const showCursor = frame >= 14 && frame <= 235;

  const fadeOut = interpolate(frame, [255, 270], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchWidth = isDrawerOpen ? 610 : isHovered ? 630 : 490;
  const headline = isDrawerOpen
    ? 'GESTRY · CONTROL CENTER'
    : isHovered
      ? 'Tulus - Hati-Hati di Jalan'
      : 'SPOTIFY · Hati-Hati...';

  const albumArtMini = (isHovered || isDrawerOpen) && !isDrawerOpen ? (
    <div
      style={{
        width: 28,
        height: 28,
        borderRadius: 5,
        border: `1.5px solid ${COLORS.good}`,
        background: 'linear-gradient(135deg, #39FF88 0%, #D4FF00 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#0B0B0A',
        fontFamily: FONT_MONO,
        fontSize: 10,
        fontWeight: 900,
        flexShrink: 0,
      }}
    >
      ♫
    </div>
  ) : undefined;

  const hoverRightControls = isHovered ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div
        style={{
          padding: '4px 9px',
          borderRadius: 4,
          backgroundColor: COLORS.volt,
          color: '#0B0B0A',
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 900,
        }}
      >
        II
      </div>
      <div
        style={{
          padding: '4px 9px',
          borderRadius: 4,
          border: `1px solid ${COLORS.borderSubtle}`,
          backgroundColor: COLORS.bgCard,
          color: COLORS.ink,
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        &gt;|
      </div>
    </div>
  ) : undefined;

  const expandedDrawer = isDrawerOpen ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 5 Tabs (v0.2.0) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 5,
          padding: 4,
          borderRadius: 6,
          backgroundColor: '#0B0B0A',
          border: '1px solid #272723',
        }}
      >
        {['Utama', 'Timer', 'AI', 'Shelf', 'Tools'].map((t, i) => (
          <div
            key={t}
            style={{
              textAlign: 'center',
              padding: '7px 0',
              borderRadius: 4,
              fontSize: 13,
              fontWeight: 800,
              backgroundColor: i === 0 ? COLORS.volt : 'transparent',
              color: i === 0 ? '#0B0B0A' : COLORS.muted,
            }}
          >
            {t}
          </div>
        ))}
      </div>

      {/* Media Card with 44x44 Album Art */}
      <div
        style={{
          borderRadius: 6,
          border: `1px solid ${COLORS.borderMuted}`,
          backgroundColor: COLORS.bgInner,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 6,
                border: `1.5px solid ${COLORS.good}`,
                background: 'linear-gradient(135deg, #39FF88 0%, #D4FF00 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0B0B0A',
                fontFamily: FONT_MONO,
                fontSize: 16,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              ♫
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.good }}>
                SPOTIFY // DIPUTAR
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, marginTop: 2 }}>
                Hati-Hati di Jalan
              </div>
              <div style={{ fontSize: 12, color: COLORS.muted }}>Tulus · Manusia</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 5,
                border: `1px solid ${COLORS.borderSubtle}`,
                backgroundColor: COLORS.bgCard,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 13,
              }}
            >
              &lt;
            </div>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 5,
                backgroundColor: COLORS.volt,
                color: '#0B0B0A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 12,
              }}
            >
              II
            </div>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 5,
                border: `1px solid ${COLORS.borderSubtle}`,
                backgroundColor: COLORS.bgCard,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 13,
              }}
            >
              &gt;
            </div>
          </div>
        </div>

        <div style={{ height: 5, backgroundColor: '#2B2B27', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', backgroundColor: COLORS.good }} />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: FONT_MONO,
            fontSize: 11,
            color: COLORS.muted,
          }}
        >
          <span>01:24</span>
          <span>04:02</span>
        </div>
      </div>

      {/* Live System Status Strip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderRadius: 5,
          border: `1px solid ${COLORS.borderMuted}`,
          backgroundColor: '#0B0B0A',
          fontFamily: FONT_MONO,
          fontSize: 11,
          fontWeight: 800,
          color: COLORS.muted,
        }}
      >
        <span style={{ color: COLORS.good }}>DAYA: 85% ⚡</span>
        <span style={{ color: COLORS.volt }}>TWS: AIRPODS PRO</span>
        <span style={{ color: COLORS.good }}>NET: WIFI-KANTOR</span>
      </div>
    </div>
  ) : undefined;

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode="music"
          width={notchWidth}
          scale={1.15}
          borderColor={COLORS.good}
          headlineColor={COLORS.good}
          dotColor={COLORS.good}
          leftAddon={albumArtMini}
          rightControls={hoverRightControls}
          expandedContent={expandedDrawer}
        />

        {showCursor && (
          <AnimatedCursor
            x={cursorX}
            y={cursorY}
            clicking={isClickingNotch}
            label={isHovered ? 'HOVER: JUDUL PENUH' : isDrawerOpen ? '5 TAB AKTIF' : undefined}
          />
        )}

        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 84,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 48,
            opacity: enter,
          }}
        >
          <div style={{ maxWidth: 820 }}>
            <SceneBadge step="01" title="DYNAMIC ISLAND 2.0 · ALBUM ART & 5 TAB" />
            <h2
              style={{
                marginTop: 22,
                marginBottom: 14,
                fontFamily: FONT_SANS,
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}
            >
              HOVER UNTUK JUDUL LENGKAP, KLIK UNTUK 5 TAB.
            </h2>
            <p style={{ margin: 0, fontSize: 23, color: COLORS.muted, lineHeight: 1.45 }}>
              Arahkan kursor untuk mengintip Album Art, judul lagu penuh &amp; kontrol cepat. Klik
              kapsul untuk membuka Utama, Timer, AI, Shelf, hingga Tools Harian.
            </p>
          </div>

          <div
            style={{
              width: 500,
              padding: 24,
              borderRadius: 8,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '8px 8px 0px #000000',
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.good, fontWeight: 800 }}>
              WINDOWS SMTC TANPA LOGIN
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              {['SPOTIFY', 'YOUTUBE', 'CHROME', 'NETFLIX', 'VLC'].map((src, idx) => {
                const active = idx === 0;
                return (
                  <span
                    key={src}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 5,
                      border: `2px solid ${active ? COLORS.good : COLORS.borderSubtle}`,
                      backgroundColor: active ? '#10291B' : COLORS.bg,
                      color: active ? COLORS.good : COLORS.muted,
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 800,
                    }}
                  >
                    {src}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
