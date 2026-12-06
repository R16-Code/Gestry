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
} from '../components/NotchVisuals';

interface EyeEventStep {
  id: string;
  start: number;
  end: number;
  eyeMode: EyeMode;
  title: string;
  notchText: string;
  desc: string;
  accent: string;
  bgTint: string;
}

const EYE_EVENTS: EyeEventStep[] = [
  {
    id: 'charging',
    start: 0,
    end: 54,
    eyeMode: 'charging',
    title: 'Colok Charger',
    notchText: 'CHARGER TERSAMBUNG · 85%',
    desc: 'Mata melengkung ceria ditemani kilat hijau saat adaptor tersambung.',
    accent: COLORS.volt,
    bgTint: '#1B1E0C',
  },
  {
    id: 'battery_unplug',
    start: 55,
    end: 109,
    eyeMode: 'battery_unplug',
    title: 'Cabut Cas & Mode Baterai',
    notchText: 'MODE BATERAI · 78%',
    desc: 'Alis miring cemas berwarna amber menandai laptop beralih ke baterai.',
    accent: COLORS.warn,
    bgTint: '#251D0A',
  },
  {
    id: 'battery_low',
    start: 110,
    end: 164,
    eyeMode: 'battery_low',
    title: 'Baterai Rendah',
    notchText: 'BATERAI RENDAH · 15%',
    desc: 'Mata menyipit lemas dengan indikator merah berkedip saat daya kritis.',
    accent: COLORS.danger,
    bgTint: '#2A120E',
  },
  {
    id: 'wifi_on',
    start: 165,
    end: 219,
    eyeMode: 'wifi_on',
    title: 'Wi-Fi Tersambung',
    notchText: 'WI-FI · WIFI-KANTOR',
    desc: 'Gelombang sinyal berdenyut di atas mata hijau ketika jaringan terhubung.',
    accent: COLORS.good,
    bgTint: '#102419',
  },
  {
    id: 'wifi_off',
    start: 220,
    end: 274,
    eyeMode: 'wifi_off',
    title: 'Wi-Fi Terputus',
    notchText: 'WI-FI TERPUTUS',
    desc: 'Mata silang (X X) bergetar merah langsung memberi sinyal saat koneksi putus.',
    accent: COLORS.danger,
    bgTint: '#2A120E',
  },
  {
    id: 'bluetooth',
    start: 275,
    end: 329,
    eyeMode: 'bluetooth',
    title: 'TWS Bluetooth & Volume',
    notchText: 'TWS TERSAMBUNG · AIRPODS',
    desc: 'Gelombang audio TWS di kiri-kanan mata, plus bar volume inline saat tombol volume ditekan.',
    accent: COLORS.good,
    bgTint: '#102419',
  },
];

export const SceneEyeExpressions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const fadeOut = interpolate(frame, [314, 330], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const activeIdx = Math.min(
    EYE_EVENTS.length - 1,
    Math.max(0, Math.floor(frame / 55))
  );
  const current = EYE_EVENTS[activeIdx];
  const isVolumeSubPhase = activeIdx === 5 && frame >= 303;

  const activeEyeMode: EyeMode = isVolumeSubPhase ? 'volume' : current.eyeMode;
  const activeAccent = isVolumeSubPhase ? COLORS.volt : current.accent;
  const activeHeadline = isVolumeSubPhase ? 'VOLUME 72%' : current.notchText;

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={activeHeadline}
          eyeMode={activeEyeMode}
          width={580}
          scale={1.15}
          borderColor={activeAccent}
          headlineColor={activeAccent}
          dotColor={activeAccent}
          inlineVolume={isVolumeSubPhase ? 72 : undefined}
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
            gap: 40,
            alignItems: 'center',
            opacity: enter,
          }}
        >
          {/* Left: Enlarged Live Eye Monitor + Story */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <SceneBadge step="02" title="8 EKSPRESI MATA ADAPTIF OS" />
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
                MATA HIDUP YANG BEREAKSI REAL-TIME.
              </h2>
              <p style={{ margin: 0, fontSize: 21, color: COLORS.muted, lineHeight: 1.45 }}>
                Bukan sekadar ikon statis—Gestry mengekspresikan kondisi Windows langsung lewat animasi mata.
              </p>
            </div>

            <div
              style={{
                borderRadius: 10,
                border: `3px solid ${activeAccent}`,
                backgroundColor: COLORS.bgCard,
                boxShadow: '10px 10px 0px #000000',
                padding: '28px 30px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    fontWeight: 800,
                    color: activeAccent,
                  }}
                >
                  EVENT AKTIF // {isVolumeSubPhase ? 'VOLUME KEYBOARD' : current.title.toUpperCase()}
                </span>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 4,
                    backgroundColor: activeAccent,
                    color: '#0B0B0A',
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 900,
                  }}
                >
                  LIVE OS
                </span>
              </div>

              <div
                style={{
                  height: 150,
                  borderRadius: 8,
                  border: `2px solid ${COLORS.borderMuted}`,
                  backgroundColor: '#0B0B0A',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AnimatedEyes mode={activeEyeMode} width={220} height={94} />
              </div>

              <p style={{ margin: 0, fontSize: 18, color: COLORS.ink, fontWeight: 600, lineHeight: 1.4 }}>
                {isVolumeSubPhase
                  ? 'Saat tombol volume ditekan, mata memunculkan equalizer dan bar level speaker inline.'
                  : current.desc}
              </p>
            </div>
          </div>

          {/* Right: 2x3 Grid of All OS Eye Expressions */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 16,
            }}
          >
            {EYE_EVENTS.map((ev, idx) => {
              const active = idx === activeIdx;
              const previewMode: EyeMode = idx === 5 && isVolumeSubPhase ? 'volume' : ev.eyeMode;
              const previewAccent = idx === 5 && isVolumeSubPhase ? COLORS.volt : ev.accent;
              return (
                <div
                  key={ev.id}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 8,
                    border: `2.5px solid ${active ? previewAccent : COLORS.borderMuted}`,
                    backgroundColor: active ? ev.bgTint : COLORS.bgCard,
                    boxShadow: active ? '6px 6px 0px #000000' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 13,
                        fontWeight: 800,
                        color: active ? previewAccent : COLORS.muted,
                      }}
                    >
                      0{idx + 1} · {ev.title.toUpperCase()}
                    </span>
                  </div>

                  <div
                    style={{
                      height: 76,
                      borderRadius: 6,
                      border: `1.5px solid ${active ? previewAccent : COLORS.borderSubtle}`,
                      backgroundColor: '#0B0B0A',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AnimatedEyes mode={previewMode} width={118} height={50} />
                  </div>

                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 800,
                      color: active ? COLORS.ink : COLORS.muted,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {idx === 5 && isVolumeSubPhase ? 'VOLUME 72%' : ev.notchText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
