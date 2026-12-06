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
  const isChrome = frame >= 62;
  const isDrawerOpen = frame >= 106 && frame <= 165;
  const isClickingNotch = frame >= 101 && frame <= 108;

  const progress = isChrome
    ? interpolate(frame, [62, 180], [28, 64], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [0, 62], [35, 58], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const cursorX = interpolate(frame, [78, 102, 162, 180], [1260, 960, 960, 1340], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [78, 102, 162, 180], [420, 46, 46, 420], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const showCursor = frame >= 76 && frame <= 176;

  const fadeOut = interpolate(frame, [166, 180], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sourceTag = isChrome ? 'CHROME' : 'SPOTIFY';
  const headline = isChrome
    ? 'CHROME · Nonton Film'
    : 'SPOTIFY · Tulus - Hati-Hati di Jalan';

  const expandedDrawer = isDrawerOpen ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 4 Mini Tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          padding: 5,
          borderRadius: 6,
          backgroundColor: '#0B0B0A',
          border: '1px solid #272723',
        }}
      >
        {['Utama', 'Timer', 'AI', 'Shelf'].map((t, i) => (
          <div
            key={t}
            style={{
              textAlign: 'center',
              padding: '7px 0',
              borderRadius: 4,
              fontSize: 14,
              fontWeight: 800,
              backgroundColor: i === 0 ? COLORS.volt : 'transparent',
              color: i === 0 ? '#0B0B0A' : COLORS.muted,
            }}
          >
            {t}
          </div>
        ))}
      </div>

      {/* Media Box */}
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
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: COLORS.good }}>
              {sourceTag} // DIPUTAR
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 3 }}>
              {isChrome ? 'Nonton Film' : 'Tulus - Hati-Hati di Jalan'}
            </div>
            <div style={{ fontSize: 13, color: COLORS.muted }}>
              {isChrome ? 'Google Chrome · Windows SMTC' : 'Spotify · Windows SMTC'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 5,
                border: `1px solid ${COLORS.borderSubtle}`,
                backgroundColor: COLORS.bgCard,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 14,
              }}
            >
              &lt;
            </div>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 5,
                backgroundColor: COLORS.volt,
                color: '#0B0B0A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              II
            </div>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 5,
                border: `1px solid ${COLORS.borderSubtle}`,
                backgroundColor: COLORS.bgCard,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 14,
              }}
            >
              &gt;
            </div>
          </div>
        </div>

        <div style={{ height: 5, backgroundColor: '#2B2B27', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', backgroundColor: COLORS.good }} />
        </div>
      </div>

      {/* 2x2 Quick Toggles */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { label: 'Kamera ON', bg: '#1E1E1B', border: COLORS.borderSubtle, color: COLORS.ink },
          { label: 'Gestur: ON', bg: '#10291B', border: COLORS.good, color: COLORS.good },
          { label: 'Peek Guard', bg: '#2B2109', border: COLORS.warn, color: COLORS.warn },
          { label: 'Lampu Layar', bg: '#181815', border: COLORS.borderSubtle, color: COLORS.ink },
        ].map((b) => (
          <div
            key={b.label}
            style={{
              textAlign: 'center',
              padding: '9px 10px',
              borderRadius: 5,
              border: `1px solid ${b.border}`,
              backgroundColor: b.bg,
              color: b.color,
              fontSize: 13,
              fontWeight: 800,
            }}
          >
            {b.label}
          </div>
        ))}
      </div>
    </div>
  ) : undefined;

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={isDrawerOpen ? 'GESTRY · CONTROL CENTER' : headline}
          eyeMode="music"
          width={isDrawerOpen ? 600 : 540}
          scale={1.15}
          borderColor={COLORS.good}
          headlineColor={COLORS.good}
          dotColor={COLORS.good}
          expandedContent={expandedDrawer}
        />

        {showCursor && <AnimatedCursor x={cursorX} y={cursorY} clicking={isClickingNotch} />}

        {/* Main Explanation Card Below Notch */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 92,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 48,
            opacity: enter,
          }}
        >
          <div style={{ maxWidth: 820 }}>
            <SceneBadge step="01" title="DYNAMIC ISLAND ADAPTIF · WINDOWS SMTC" />
            <h2
              style={{
                marginTop: 22,
                marginBottom: 14,
                fontFamily: FONT_SANS,
                fontSize: 58,
                fontWeight: 900,
                lineHeight: 1.04,
                letterSpacing: '-0.025em',
              }}
            >
              SINKRON LINTAS APLIKASI TANPA LOGIN.
            </h2>
            <p style={{ margin: 0, fontSize: 24, color: COLORS.muted, lineHeight: 1.45 }}>
              Otomatis mengenali lagu dari Spotify, video YouTube, Netflix, hingga Chrome melalui
              Windows SMTC. Klik kapsul untuk kontrol cepat bebas scrollbar.
            </p>
          </div>

          <div
            style={{
              width: 500,
              padding: 26,
              borderRadius: 8,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '8px 8px 0px #000000',
            }}
          >
            <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.good, fontWeight: 800 }}>
              SUMBER TERDETEKSI AKTIF
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              {['SPOTIFY', 'CHROME', 'YOUTUBE', 'NETFLIX', 'VLC'].map((src) => {
                const active = src === sourceTag;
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
