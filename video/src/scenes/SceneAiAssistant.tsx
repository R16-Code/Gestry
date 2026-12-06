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

export const SceneAiAssistant: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const fadeOut = interpolate(frame, [255, 270], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 3 sequential conversational + tool turns across 270 frames (9.0s)
  const turn1User = frame >= 6;
  const turn1Bot = frame >= 30;
  const turn2User = frame >= 92;
  const turn2Bot = frame >= 122;
  const turn3User = frame >= 180;
  const turn3Bot = frame >= 210;

  const isThinkingNow =
    (turn1User && !turn1Bot) ||
    (turn2User && !turn2Bot) ||
    (turn3User && !turn3Bot);

  const headline = isThinkingNow
    ? 'AI SEDANG MEMPROSES...'
    : turn3Bot
      ? 'MODE KERJA · 3 APP DIBUKA'
      : turn2Bot
        ? 'CUACA JAKARTA · 31°C'
        : turn1Bot
          ? 'HASIL HITUNG · 72.000'
          : 'ASISTEN AI · SIAP';

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={isThinkingNow ? 'thinking' : turn3Bot || turn2Bot || turn1Bot ? 'happy' : 'idle'}
          width={580}
          scale={1.15}
          borderColor={turn3Bot ? COLORS.good : COLORS.volt}
          headlineColor={turn3Bot ? COLORS.good : COLORS.volt}
          dotColor={isThinkingNow ? COLORS.volt : COLORS.good}
        />

        <div
          style={{
            position: 'absolute',
            top: 150,
            left: 110,
            right: 110,
            bottom: 70,
            display: 'grid',
            gridTemplateColumns: '1.2fr 0.95fr',
            gap: 44,
            alignItems: 'center',
            opacity: enter,
          }}
        >
          {/* Left: Interactive Dual-Mode AI Chat Window */}
          <div
            style={{
              height: 670,
              borderRadius: 10,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '10px 10px 0px #000000',
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 18,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: COLORS.volt }}>
                ASISTEN AI · CHAT &amp; AKSI OS
              </span>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: 4,
                  backgroundColor: '#10291B',
                  border: `1px solid ${COLORS.good}`,
                  color: COLORS.good,
                }}
              >
                GEMINI + OFFLINE TOOLS
              </span>
            </div>

            <div
              style={{
                flex: 1,
                borderRadius: 8,
                border: `2px solid ${COLORS.borderMuted}`,
                backgroundColor: '#0B0B0A',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                overflow: 'hidden',
              }}
            >
              {turn1User && (
                <div style={{ alignSelf: 'flex-end', maxWidth: '75%', padding: '10px 16px', borderRadius: 8, backgroundColor: COLORS.volt, color: '#0B0B0A', fontSize: 18, fontWeight: 800 }}>
                  15% dari 480rb
                </div>
              )}
              {turn1Bot && (
                <div style={{ alignSelf: 'flex-start', maxWidth: '82%', padding: '12px 16px', borderRadius: 8, backgroundColor: COLORS.bgCard, border: `1.5px solid ${COLORS.borderSubtle}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt, marginBottom: 4 }}>
                    <span>OFFLINE KALKULATOR</span>
                    <span style={{ color: COLORS.muted }}>Salin</span>
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.ink }}>
                    15% × 480.000 = <strong style={{ color: COLORS.good }}>72.000</strong>
                  </div>
                </div>
              )}

              {turn2User && (
                <div style={{ alignSelf: 'flex-end', maxWidth: '75%', padding: '10px 16px', borderRadius: 8, backgroundColor: COLORS.volt, color: '#0B0B0A', fontSize: 18, fontWeight: 800 }}>
                  Cuaca Jakarta hari ini
                </div>
              )}
              {turn2Bot && (
                <div style={{ alignSelf: 'flex-start', maxWidth: '86%', padding: '12px 16px', borderRadius: 8, backgroundColor: COLORS.bgCard, border: `1.5px solid ${COLORS.borderSubtle}` }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt, marginBottom: 4 }}>
                    TOOL · OPEN-METEO LIVE
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.ink }}>
                    Jakarta: 31°C · Cerah Berawan · Angin 11 km/j
                  </div>
                </div>
              )}

              {turn3User && (
                <div style={{ alignSelf: 'flex-end', maxWidth: '75%', padding: '10px 16px', borderRadius: 8, backgroundColor: COLORS.volt, color: '#0B0B0A', fontSize: 18, fontWeight: 800 }}>
                  Aktifkan Mode Kerja
                </div>
              )}
              {turn3Bot && (
                <div style={{ alignSelf: 'flex-start', maxWidth: '88%', padding: '12px 16px', borderRadius: 8, backgroundColor: COLORS.bgCard, border: `1.5px solid ${COLORS.good}` }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt, marginBottom: 4 }}>
                    GEMINI · AKSI DESKTOP
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 700, color: COLORS.ink, marginBottom: 8 }}>
                    Siap! Membuka aplikasi Mode Kerja sekarang.
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                    {['✓ Chrome', '✓ Spotify', '✓ Timer 25m'].map((tag) => (
                      <span key={tag} style={{ padding: '4px 10px', borderRadius: 4, backgroundColor: '#10291B', border: `1px solid ${COLORS.good}`, color: COLORS.good }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 16px',
                borderRadius: 6,
                border: `2px solid ${COLORS.borderSubtle}`,
                backgroundColor: '#0B0B0A',
              }}
            >
              <span style={{ fontSize: 16, color: COLORS.muted }}>
                Tanya AI, hitung diskon, cek cuaca, atau buka app Windows...
              </span>
              <span
                style={{
                  padding: '8px 18px',
                  borderRadius: 5,
                  backgroundColor: COLORS.volt,
                  color: '#0B0B0A',
                  fontSize: 14,
                  fontWeight: 900,
                }}
              >
                Kirim
              </span>
            </div>
          </div>

          {/* Right: Editorial Explanation + Provider Chips */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <SceneBadge step="04" title="ASISTEN AI INTERAKTIF DUA-MODE" />
              <h2
                style={{
                  marginTop: 20,
                  marginBottom: 14,
                  fontFamily: FONT_SANS,
                  fontSize: 52,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.025em',
                }}
              >
                NGOBROL, HITUNG CEPAT &amp; EKSEKUSI TUGAS.
              </h2>
              <p style={{ margin: 0, fontSize: 22, color: COLORS.muted, lineHeight: 1.45 }}>
                Kalkulator diskon/unit presisi dan cuaca Open-Meteo berjalan instan tanpa setup,
                lengkap dengan chat AI multi-turn via API Key lokalmu.
              </p>
            </div>

            <div
              style={{
                padding: 24,
                borderRadius: 8,
                border: `2px solid ${COLORS.borderSubtle}`,
                backgroundColor: COLORS.bgCard,
                boxShadow: '6px 6px 0px #000000',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: COLORS.volt }}>
                DUKUNGAN PROVIDER (BYOK + OFFLINE)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800 }}>
                {['GEMINI FLASH', 'GROQ', 'OPENROUTER', 'OPENAI', 'TOOL OFFLINE'].map((p, i) => (
                  <span
                    key={p}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 5,
                      border: `2px solid ${i === 0 || i === 4 ? COLORS.volt : COLORS.borderSubtle}`,
                      backgroundColor: i === 0 || i === 4 ? '#1B1E0C' : '#0B0B0A',
                      color: i === 0 || i === 4 ? COLORS.volt : COLORS.ink,
                    }}
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
