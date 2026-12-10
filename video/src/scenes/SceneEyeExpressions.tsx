import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  AnimatedEyes,
  COLORS,
  DesktopBackdropGrid,
  FONT_MONO,
  FONT_SANS,
  SceneBadge,
  TopDynamicIsland,
  type EyeMode,
  type EyeStyleId,
} from '../components/NotchVisuals';

const STYLE_CHOICES: {
  id: EyeStyleId;
  label: string;
  hint: string;
  desc: string;
}[] = [
  {
    id: 'neo',
    label: 'Neo Block',
    hint: 'Kotak tegas',
    desc: 'Siluet persegi ivory klasik dengan kilau sudut khas Gestry.',
  },
  {
    id: 'pill',
    label: 'Soft Pill',
    hint: 'Kapsul lembut',
    desc: 'Mata oval warm cream dengan rona pipi lembut yang ramah.',
  },
  {
    id: 'visor',
    label: 'Cyber Visor',
    hint: 'Visor neon',
    desc: 'Bingkai visor gelap menyatu dengan bar HUD neon warna aksen.',
  },
];

const EYE_EVENTS: {
  id: string;
  eyeMode: EyeMode;
  title: string;
  notchText: string;
  accent: string;
  bgTint: string;
}[] = [
  { id: 'charging', eyeMode: 'charging', title: 'Colok Charger', notchText: 'CHARGER TERSAMBUNG · 85%', accent: COLORS.volt, bgTint: '#1B1E0C' },
  { id: 'wifi_on', eyeMode: 'wifi_on', title: 'Wi-Fi Terhubung', notchText: 'WI-FI · WIFI-KANTOR', accent: COLORS.good, bgTint: '#102419' },
  { id: 'bluetooth', eyeMode: 'bluetooth', title: 'TWS Bluetooth', notchText: 'TWS TERSAMBUNG · AIRPODS', accent: COLORS.good, bgTint: '#102419' },
  { id: 'volume', eyeMode: 'volume', title: 'Volume Keyboard', notchText: 'VOLUME 72%', accent: COLORS.volt, bgTint: '#1B1E0C' },
];

export const SceneEyeExpressions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const fadeOut = interpolate(frame, [284, 300], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 0..149 (5s): Showcase 3 Eye Styles (50 frames each)
  // 150..299 (5s): Showcase OS Live Eye Reactions (37 frames each)
  const isReactionPhase = frame >= 150;
  const styleIdx = Math.min(2, Math.floor(frame / 50));
  const activeStyle = STYLE_CHOICES[styleIdx];
  const reactIdx = Math.min(3, Math.floor(Math.max(0, frame - 150) / 38));
  const activeReact = EYE_EVENTS[reactIdx];

  const notchEyeMode: EyeMode = isReactionPhase ? activeReact.eyeMode : 'idle';
  const notchStyle: EyeStyleId = isReactionPhase ? 'neo' : activeStyle.id;
  const notchAccent = isReactionPhase ? activeReact.accent : COLORS.volt;
  const notchHeadline = isReactionPhase
    ? activeReact.notchText
    : `GAYA MATA · ${activeStyle.label.toUpperCase()}`;

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={notchHeadline}
          eyeMode={notchEyeMode}
          eyeStyle={notchStyle}
          width={580}
          scale={1.15}
          borderColor={notchAccent}
          headlineColor={notchAccent}
          dotColor={notchAccent}
          inlineVolume={isReactionPhase && activeReact.id === 'volume' ? 72 : undefined}
        />

        <div
          style={{
            position: 'absolute',
            top: 150,
            left: 110,
            right: 110,
            bottom: 70,
            display: 'grid',
            gridTemplateColumns: '1fr 1.25fr',
            gap: 44,
            alignItems: 'center',
            opacity: enter,
          }}
        >
          {/* Left: Enlarged Live Eye Monitor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <SceneBadge
                step="02"
                title={isReactionPhase ? 'EKSPRESI MATA ADAPTIF OS' : '3 GAYA MATA DYNAMIC ISLAND'}
              />
              <h2
                style={{
                  marginTop: 18,
                  marginBottom: 10,
                  fontFamily: FONT_SANS,
                  fontSize: 50,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.025em',
                }}
              >
                {isReactionPhase ? 'BEREAKSI NYATA PADA STATUS WINDOWS.' : 'PILIH KARAKTER MATAMU SENDIRI.'}
              </h2>
              <p style={{ margin: 0, fontSize: 21, color: COLORS.muted, lineHeight: 1.45 }}>
                {isReactionPhase
                  ? 'Colok cas, Wi-Fi, TWS Bluetooth, hingga tombol volume langsung memicu ekspresi mata adaptif.'
                  : 'Tiga gaya mata berbeda (Neo Block, Soft Pill, Cyber Visor) tersinkron ke Island & Dashboard.'}
              </p>
            </div>

            <div
              style={{
                borderRadius: 10,
                border: `3px solid ${notchAccent}`,
                backgroundColor: COLORS.bgCard,
                boxShadow: '10px 10px 0px #000000',
                padding: '26px 28px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: notchAccent }}>
                  {isReactionPhase
                    ? `EVENT OS // ${activeReact.title.toUpperCase()}`
                    : `PREVIEW // ${activeStyle.label.toUpperCase()}`}
                </span>
                <span style={{ padding: '4px 10px', borderRadius: 4, backgroundColor: notchAccent, color: '#0B0B0A', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 900 }}>
                  LIVE
                </span>
              </div>

              <div
                style={{
                  height: 144,
                  borderRadius: 8,
                  border: `2px solid ${COLORS.borderMuted}`,
                  backgroundColor: '#0B0B0A',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AnimatedEyes mode={notchEyeMode} eyeStyle={notchStyle} width={220} height={94} />
              </div>

              <p style={{ margin: 0, fontSize: 17, color: COLORS.ink, fontWeight: 600, lineHeight: 1.4 }}>
                {isReactionPhase ? activeReact.notchText : activeStyle.desc}
              </p>
            </div>
          </div>

          {/* Right: 3 Style Cards + 4 OS Reaction Cards matching SettingsView & Desktop */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ padding: 20, borderRadius: 10, border: `2px solid ${COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, boxShadow: '8px 8px 0px #000000', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: COLORS.volt }}>
                PENGATURAN · GAYA MATA DYNAMIC ISLAND
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {STYLE_CHOICES.map((st, i) => {
                  const selected = !isReactionPhase && styleIdx === i;
                  return (
                    <div
                      key={st.id}
                      style={{
                        padding: 14,
                        borderRadius: 8,
                        border: `2.5px solid ${selected ? COLORS.volt : COLORS.borderMuted}`,
                        backgroundColor: selected ? '#171713' : '#0B0B0A',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ borderRadius: 99, border: '1px solid #262622', backgroundColor: '#090908', padding: '12px 0', display: 'flex', justifyContent: 'center' }}>
                        <AnimatedEyes mode="idle" eyeStyle={st.id} width={76} height={32} />
                      </div>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: selected ? COLORS.volt : COLORS.ink }}>
                          {st.label}
                        </div>
                        <div style={{ fontSize: 12, color: COLORS.muted }}>{st.hint}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {EYE_EVENTS.map((ev, i) => {
                const selected = isReactionPhase && reactIdx === i;
                return (
                  <div
                    key={ev.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 8,
                      border: `2px solid ${selected ? ev.accent : COLORS.borderMuted}`,
                      backgroundColor: selected ? ev.bgTint : COLORS.bgCard,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: selected ? ev.accent : COLORS.muted }}>
                        {ev.title.toUpperCase()}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink, marginTop: 2 }}>
                        {ev.notchText}
                      </div>
                    </div>
                    <AnimatedEyes mode={ev.eyeMode} width={64} height={28} />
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
