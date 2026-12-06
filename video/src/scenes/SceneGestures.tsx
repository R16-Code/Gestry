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

const HAND_PTS: [number, number][] = [
  [180, 290],
  [125, 250],
  [98, 200],
  [92, 155],
  [112, 128], // thumb tip 4
  [145, 185],
  [142, 130],
  [136, 98],
  [124, 114], // index tip 8
  [178, 180],
  [182, 118],
  [186, 76],
  [188, 48],
  [210, 188],
  [222, 128],
  [228, 92],
  [234, 66],
  [236, 206],
  [258, 162],
  [270, 132],
  [280, 108],
];

const HAND_LINKS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export const SceneGestures: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const volNum = Math.round(
    interpolate(frame, [28, 96], [42, 78], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const showingVolume = frame >= 24 && frame <= 112;
  const handLiftY = interpolate(frame, [28, 96], [18, -32], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pinchGap = interpolate(frame, [28, 60, 96], [28, 12, 12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const fadeOut = interpolate(frame, [166, 180], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const headline = showingVolume
    ? `VOLUME ${volNum}%`
    : frame >= 112
      ? 'MEDIA BERIKUTNYA'
      : 'MENDETEKSI GESTUR...';

  const gesturesList = [
    { pose: 'TELAPAK TERBUKA', action: 'Putar / Jeda Media', delay: 20 },
    { pose: 'GESER KANAN / KIRI', action: 'Media Berikutnya / Sebelumnya', delay: 42 },
    { pose: '1 - 4 JARI KUSTOM', action: 'Scroll · Toggle Gestur · Matikan Kamera', delay: 64 },
  ];

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={frame >= 112 && frame <= 140 ? 'happy' : 'hand'}
          width={560}
          scale={1.15}
          borderColor={COLORS.volt}
          headlineColor={COLORS.volt}
          dotColor={COLORS.volt}
        />

        <div
          style={{
            position: 'absolute',
            top: 155,
            left: 110,
            right: 110,
            bottom: 70,
            display: 'grid',
            gridTemplateColumns: '1fr 1.15fr',
            gap: 44,
            alignItems: 'center',
            opacity: enter,
          }}
        >
          {/* Left: Vector Hand Radar + Live Volume Bar */}
          <div
            style={{
              height: 680,
              borderRadius: 10,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '10px 10px 0px #000000',
              padding: 32,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: COLORS.volt }}>
                MEDIAPIPE LOKAL · JEPIT JARI
              </span>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 4,
                  backgroundColor: '#10291B',
                  border: `1px solid ${COLORS.good}`,
                  color: COLORS.good,
                }}
              >
                TANGAN: TERDETEKSI
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <svg width="360" height="330" viewBox="0 0 360 330" fill="none">
                <g transform={`translate(0, ${handLiftY})`}>
                  {HAND_LINKS.map(([a, b], idx) => {
                    const p1 = HAND_PTS[a];
                    const p2 = HAND_PTS[b];
                    const p2y = b === 4 ? p2[1] - pinchGap * 0.25 : b === 8 ? p2[1] + pinchGap * 0.25 : p2[1];
                    return (
                      <line
                        key={idx}
                        x1={p1[0]}
                        y1={p1[1]}
                        x2={p2[0]}
                        y2={p2y}
                        stroke={COLORS.volt}
                        strokeWidth={4}
                        strokeLinecap="square"
                      />
                    );
                  })}
                  {HAND_PTS.map(([px, py], i) => {
                    const adjY = i === 4 ? py - pinchGap * 0.25 : i === 8 ? py + pinchGap * 0.25 : py;
                    const isPinch = i === 4 || i === 8;
                    return (
                      <circle
                        key={i}
                        cx={px}
                        cy={adjY}
                        r={isPinch ? 9 : i % 4 === 0 && i > 0 ? 6 : 4}
                        fill={isPinch ? COLORS.good : COLORS.ink}
                        stroke="#0B0B0A"
                        strokeWidth={2}
                      />
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Volume Meter */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, color: COLORS.muted }}>
                  VOLUME SPEAKER WINDOWS
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 40, fontWeight: 900, color: COLORS.volt }}>
                  {volNum}%
                </span>
              </div>
              <div
                style={{
                  height: 28,
                  width: '100%',
                  borderRadius: 4,
                  border: `2px solid ${COLORS.chalk}`,
                  backgroundColor: '#0B0B0A',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${volNum}%`,
                    height: '100%',
                    backgroundColor: COLORS.volt,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Custom Gestures List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <SceneBadge step="02" title="KENDALI GESTUR UDARA TANPA SENTUH" />
              <h2
                style={{
                  marginTop: 20,
                  marginBottom: 12,
                  fontSize: 54,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.025em',
                }}
              >
                ATUR AUDIO &amp; AKSI HARIAN DARI JARAK DUDUK.
              </h2>
              <p style={{ margin: 0, fontSize: 22, color: COLORS.muted, lineHeight: 1.45 }}>
                Jepit jempol dan telunjuk lalu geser naik-turun untuk mengatur volume sistem
                secara presisi, atau gunakan pose 1 hingga 4 jari sesuai kebiasaanmu.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 10 }}>
              {gesturesList.map((g, idx) => {
                const cardIn = spring({
                  frame: Math.max(0, frame - g.delay),
                  fps,
                  config: { damping: 16, stiffness: 150 },
                });
                const highlighted = idx === 1 && frame >= 112;
                return (
                  <div
                    key={g.pose}
                    style={{
                      padding: '18px 22px',
                      borderRadius: 8,
                      border: `2px solid ${highlighted ? COLORS.volt : COLORS.borderSubtle}`,
                      backgroundColor: highlighted ? '#181814' : COLORS.bgCard,
                      boxShadow: '6px 6px 0px #000000',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                      opacity: cardIn,
                      transform: `translateX(${interpolate(cardIn, [0, 1], [36, 0])}px)`,
                    }}
                  >
                    <span style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 800, color: COLORS.volt }}>
                      {g.pose}
                    </span>
                    <span style={{ fontSize: 19, fontWeight: 700, color: COLORS.ink, textAlign: 'right' }}>
                      {g.action}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
