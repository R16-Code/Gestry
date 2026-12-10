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
  // 0..35: Living Standby slim capsule (clock + battery + dot)
  // 36..115: Hover bar with live clock, RAM, battery + 3 authentic Quick Action icons (Kamera, Capture, AI)
  // 116..254: Expanded 5-tab Dynamic Island (Utama | Timer | AI | Shelf | Tools) + Media Card + 2x2 System Monitor Grid with Network Speed ↓/↑
  // 255..270: fade out
  const isHovered = frame >= 36 && frame < 116;
  const isDrawerOpen = frame >= 116;
  const isClickingNotch = frame >= 111 && frame <= 118;

  const progress = interpolate(frame, [0, 270], [32, 68], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cursorX = interpolate(frame, [16, 42, 114, 155, 225], [1260, 960, 960, 1140, 1280], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cursorY = interpolate(frame, [16, 42, 114, 155, 225], [360, 44, 44, 140, 380], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const showCursor = frame >= 14 && frame <= 235;

  const fadeOut = interpolate(frame, [255, 270], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const notchWidth = isDrawerOpen ? 610 : isHovered ? 640 : 450;
  const headline = isDrawerOpen
    ? 'GESTRY'
    : isHovered
      ? '09:42 · Sen, 10 Des'
      : '09:42 · SIAP';

  // Exact v0.4.0 Standby Hover Bar quick-action icons (Kamera, Quick Capture, AI)
  const hoverRightControls = isHovered ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: COLORS.muted, marginRight: 4 }}>
        RAM <strong style={{ color: COLORS.ink }}>54%</strong> · <strong style={{ color: COLORS.good }}>⚡85%</strong>
      </span>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 5,
          border: `1.5px solid rgba(57,255,136,0.7)`,
          backgroundColor: '#10291B',
          color: COLORS.good,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 900,
        }}
      >
        CAM
      </div>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 5,
          border: `1.5px solid ${COLORS.borderSubtle}`,
          backgroundColor: '#1E1E1B',
          color: COLORS.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 900,
        }}
      >
        CAP
      </div>
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 5,
          border: `1.5px solid rgba(212,255,0,0.65)`,
          backgroundColor: '#181815',
          color: COLORS.volt,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_MONO,
          fontSize: 12,
          fontWeight: 900,
        }}
      >
        AI
      </div>
    </div>
  ) : (
    <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: COLORS.good }}>
      85%⚡
    </span>
  );

  // Exact v0.4.0 Expanded Tab 1 (Utama): 5 Tabs + Media Card + 2x2 System Monitor Grid
  const expandedDrawer = isDrawerOpen ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
              padding: '6px 0',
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

      {/* Compact Media Card */}
      <div
        style={{
          borderRadius: 6,
          border: `1px solid ${COLORS.borderMuted}`,
          backgroundColor: COLORS.bgInner,
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 5,
                border: `1.5px solid ${COLORS.good}`,
                background: 'linear-gradient(135deg, #39FF88 0%, #D4FF00 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0B0B0A',
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              ♫
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 10, fontWeight: 800, color: COLORS.good }}>
                SPOTIFY // DIPUTAR
              </div>
              <div style={{ fontSize: 14, fontWeight: 800 }}>Hati-Hati di Jalan</div>
              <div style={{ fontSize: 11, color: COLORS.muted }}>Tulus · Manusia</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 5 }}>
            <div style={{ width: 28, height: 28, borderRadius: 4, border: `1px solid ${COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_MONO, fontSize: 12 }}>
              &lt;
            </div>
            <div style={{ width: 28, height: 28, borderRadius: 4, backgroundColor: COLORS.volt, color: '#0B0B0A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 11 }}>
              II
            </div>
            <div style={{ width: 28, height: 28, borderRadius: 4, border: `1px solid ${COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_MONO, fontSize: 12 }}>
              &gt;
            </div>
          </div>
        </div>

        <div style={{ height: 4, backgroundColor: '#2B2B27', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', backgroundColor: COLORS.good }} />
        </div>
      </div>

      {/* Exact v0.4.0 2x2 System Monitor Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, fontFamily: FONT_MONO, fontSize: 11 }}>
        {/* Card 1: DAYA + AWAKE */}
        <div style={{ padding: '7px 10px', borderRadius: 5, border: '1px solid #272723', backgroundColor: '#0B0B0A', display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
            <span style={{ color: '#7F7B71' }}>
              DAYA <span style={{ color: COLORS.volt }}>· AWAKE</span>
            </span>
            <span style={{ color: COLORS.good }}>⚡ 85%</span>
          </div>
          <div style={{ height: 3, borderRadius: 99, backgroundColor: '#1C1C18', overflow: 'hidden' }}>
            <div style={{ width: '85%', height: '100%', backgroundColor: COLORS.good }} />
          </div>
        </div>

        {/* Card 2: RAM & CPU */}
        <div style={{ padding: '7px 10px', borderRadius: 5, border: '1px solid #272723', backgroundColor: '#0B0B0A', display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
            <span style={{ color: '#7F7B71' }}>
              RAM <span style={{ color: COLORS.ink }}>54%</span>
            </span>
            <span style={{ color: '#7F7B71' }}>
              CPU <span style={{ color: COLORS.volt }}>9%</span>
            </span>
          </div>
          <div style={{ height: 3, borderRadius: 99, backgroundColor: '#1C1C18', overflow: 'hidden' }}>
            <div style={{ width: '54%', height: '100%', backgroundColor: COLORS.volt }} />
          </div>
        </div>

        {/* Card 3: AUDIO VOLUME */}
        <div style={{ padding: '7px 10px', borderRadius: 5, border: '1px solid #272723', backgroundColor: '#0B0B0A', display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
            <span style={{ color: COLORS.good }}>TWS <span style={{ color: COLORS.ink }}>AIRPODS</span></span>
            <span style={{ color: COLORS.volt }}>74%</span>
          </div>
          <div style={{ height: 4, borderRadius: 99, backgroundColor: '#1C1C18', overflow: 'hidden' }}>
            <div style={{ width: '74%', height: '100%', backgroundColor: COLORS.volt }} />
          </div>
        </div>

        {/* Card 4: WI-FI + Real-Time Network Speed ↓/↑ */}
        <div style={{ padding: '7px 10px', borderRadius: 5, border: '1px solid #272723', backgroundColor: '#0B0B0A', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
            <span style={{ color: '#7F7B71' }}>WI-FI</span>
            <span style={{ color: COLORS.good }}>WIFI-KANTOR</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 800 }}>
            <span style={{ color: COLORS.volt }}>↓ 14.2 MB/s</span>
            <span style={{ color: COLORS.muted }}>↑ 1.8 MB/s</span>
          </div>
        </div>
      </div>
    </div>
  ) : undefined;

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={isDrawerOpen ? 'idle' : 'music'}
          width={notchWidth}
          scale={1.12}
          borderColor={isHovered ? COLORS.volt : COLORS.good}
          headlineColor={isDrawerOpen ? COLORS.ink : COLORS.good}
          dotColor={COLORS.good}
          rightControls={hoverRightControls}
          expandedContent={expandedDrawer}
        />

        {showCursor && (
          <AnimatedCursor
            x={cursorX}
            y={cursorY}
            clicking={isClickingNotch}
            label={isHovered ? 'HOVER: 3 AKSI CEPAT' : isDrawerOpen ? 'MONITOR 2×2 + NET SPEED' : undefined}
          />
        )}

        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 92,
            display: 'grid',
            gridTemplateColumns: '1.15fr 0.85fr',
            gap: 44,
            alignItems: 'end',
            opacity: enter,
          }}
        >
          <div>
            <SceneBadge step="01" title="LIVING STANDBY & MONITOR 2×2" />
            <h2
              style={{
                marginTop: 18,
                marginBottom: 14,
                fontFamily: FONT_SANS,
                fontSize: 54,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}
            >
              STANDBY HIDUP, KONTROL 1 KLIK &amp; TELEMETRI REAL-TIME.
            </h2>
            <p style={{ margin: 0, fontSize: 22, color: COLORS.muted, lineHeight: 1.45, maxWidth: 820 }}>
              Hover untuk menyalakan kamera, Quick Capture, atau membuka AI seketika. Klik
              untuk memantau RAM, CPU, volume, dan kecepatan internet ↓/↑ tanpa membuka aplikasi lain.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { label: 'STANDBY HOVER BAR', detail: 'Jam + RAM + 3 Aksi Cepat', active: isHovered },
              { label: 'SYSTEM MONITOR 2×2', detail: 'Daya · RAM/CPU · Vol · Wi-Fi', active: isDrawerOpen },
              { label: 'NET SPEED ↓ / ↑', detail: 'Trafik Win32 GetIfTable2', active: isDrawerOpen },
              { label: 'GLOBAL HOTKEY', detail: 'Alt+G Tampil / Sembunyi', active: false },
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  padding: '16px 18px',
                  borderRadius: 8,
                  border: `2px solid ${card.active ? COLORS.volt : COLORS.borderSubtle}`,
                  backgroundColor: card.active ? '#181814' : COLORS.bgCard,
                  boxShadow: '6px 6px 0px #000000',
                }}
              >
                <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: card.active ? COLORS.volt : COLORS.good }}>
                  {card.label}
                </div>
                <div style={{ marginTop: 6, fontSize: 16, fontWeight: 700, color: COLORS.ink }}>
                  {card.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
