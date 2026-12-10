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
  const fadeOut = interpolate(frame, [314, 330], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 330 frames (11.0s):
  // 0..35: Quick AI Spotlight opened via Alt+Space + OCR Layar -> AI attached
  // 36..170: Click "Jelaskan" chip -> Groq replies in "Santai" tone
  // 171..314: Ask "Buka Task Manager" -> launches Windows System Utility directly
  const ocrAttached = frame >= 12 && frame < 55;
  const turn1User = frame >= 55;
  const turn1Bot = frame >= 88;
  const turn2User = frame >= 182;
  const turn2Bot = frame >= 216;

  const isThinkingNow = (turn1User && !turn1Bot) || (turn2User && !turn2Bot);

  const headline = isThinkingNow
    ? 'AI SEDANG MEMPROSES...'
    : turn2Bot
      ? 'TASK MANAGER DIBUKA'
      : turn1Bot
        ? 'PENJELASAN ERROR SIAP'
        : 'ALT+SPACE · QUICK AI SPOTLIGHT';

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={isThinkingNow ? 'thinking' : turn2Bot || turn1Bot ? 'happy' : 'idle'}
          width={580}
          scale={1.15}
          borderColor={turn2Bot ? COLORS.good : COLORS.volt}
          headlineColor={turn2Bot ? COLORS.good : COLORS.volt}
          dotColor={isThinkingNow ? COLORS.volt : COLORS.good}
          rightControls={
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                border: `1px solid ${COLORS.volt}`,
                backgroundColor: '#171712',
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 800,
                color: COLORS.volt,
              }}
            >
              Alt+Space
            </span>
          }
        />

        <div
          style={{
            position: 'absolute',
            top: 150,
            left: 110,
            right: 110,
            bottom: 70,
            display: 'grid',
            gridTemplateColumns: '1.22fr 0.92fr',
            gap: 44,
            alignItems: 'center',
            opacity: enter,
          }}
        >
          {/* Left: Authentic v0.4.0 AiAssistantView */}
          <div
            style={{
              height: 700,
              borderRadius: 10,
              border: `3px solid ${COLORS.chalk}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '10px 10px 0px #000000',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            {/* Header with Tone Switcher matching AiAssistantView.tsx */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: COLORS.volt }}>
                CHAT &amp; PERINTAH CEPAT
              </span>
              <div style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 6, border: `1px solid ${COLORS.borderMuted}`, backgroundColor: '#0B0B0A', fontSize: 12, fontWeight: 800 }}>
                {['Santai', 'Ringkas', 'Profesional'].map((tone, i) => (
                  <span
                    key={tone}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 4,
                      backgroundColor: i === 0 ? COLORS.volt : 'transparent',
                      color: i === 0 ? '#0B0B0A' : COLORS.muted,
                    }}
                  >
                    {tone}
                  </span>
                ))}
              </div>
            </div>

            {/* Chat history */}
            <div
              style={{
                flex: 1,
                borderRadius: 8,
                border: `2px solid ${COLORS.borderMuted}`,
                backgroundColor: '#0B0B0A',
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                overflow: 'hidden',
              }}
            >
              {turn1User && (
                <div style={{ alignSelf: 'flex-end', maxWidth: '82%', padding: '10px 14px', borderRadius: 8, backgroundColor: COLORS.volt, color: '#0B0B0A', fontSize: 15, fontWeight: 800 }}>
                  Jelaskan isi teks OCR Layar ini: "Error TS2339: soundFeedback..."
                </div>
              )}
              {turn1Bot && (
                <div style={{ alignSelf: 'flex-start', maxWidth: '88%', padding: '12px 16px', borderRadius: 8, backgroundColor: COLORS.bgCard, border: `1.5px solid ${COLORS.borderSubtle}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt, marginBottom: 4 }}>
                    <span>GROQ · GAYA SANTAI</span>
                    <span style={{ color: COLORS.muted }}>Salin</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.ink, lineHeight: 1.4 }}>
                    Properti <code style={{ color: COLORS.volt }}>soundFeedback</code> belum ada di interface <code style={{ color: COLORS.volt }}>UserSettings</code>—ganti ke <code style={{ color: COLORS.good }}>soundEnabled</code> ya!
                  </div>
                </div>
              )}

              {turn2User && (
                <div style={{ alignSelf: 'flex-end', maxWidth: '75%', padding: '10px 14px', borderRadius: 8, backgroundColor: COLORS.volt, color: '#0B0B0A', fontSize: 15, fontWeight: 800 }}>
                  Buka Task Manager dong
                </div>
              )}
              {turn2Bot && (
                <div style={{ alignSelf: 'flex-start', maxWidth: '86%', padding: '12px 16px', borderRadius: 8, backgroundColor: COLORS.bgCard, border: `1.5px solid ${COLORS.good}` }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt, marginBottom: 4 }}>
                    GROQ · UTILITAS WINDOWS
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.ink, marginBottom: 8 }}>
                    Siap, saya buka Task Manager sekarang.
                  </div>
                  <span style={{ padding: '4px 10px', borderRadius: 4, backgroundColor: '#10291B', border: `1px solid ${COLORS.good}`, color: COLORS.good, fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                    ✓ Buka aplikasi Task Manager
                  </span>
                </div>
              )}
            </div>

            {/* Attachment toolbar + Context preview card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ padding: '6px 12px', borderRadius: 6, border: `1.5px solid ${COLORS.borderSubtle}`, backgroundColor: '#141412', fontSize: 13, fontWeight: 700, color: COLORS.ink }}>
                  Sisipkan Clipboard
                </span>
                <span style={{ padding: '6px 12px', borderRadius: 6, border: `1.5px solid ${ocrAttached ? COLORS.volt : COLORS.borderSubtle}`, backgroundColor: '#141412', fontSize: 13, fontWeight: 700, color: ocrAttached ? COLORS.volt : COLORS.ink }}>
                  OCR Layar → AI
                </span>
              </div>

              {ocrAttached && (
                <div style={{ padding: 12, borderRadius: 8, border: `1.5px solid ${COLORS.volt}`, backgroundColor: '#12120F', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: COLORS.volt }}>
                    LAMPIRAN OCR LAYAR · 64 KARAKTER
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12, fontWeight: 800 }}>
                    {['Jelaskan', 'Terjemahkan ID', 'Rangkum', 'Perbaiki / Solusi'].map((qa, idx) => (
                      <span
                        key={qa}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 5,
                          border: `1.5px solid ${idx === 0 ? COLORS.volt : COLORS.borderSubtle}`,
                          backgroundColor: idx === 0 ? COLORS.volt : '#0B0B0A',
                          color: idx === 0 ? '#0B0B0A' : COLORS.ink,
                        }}
                      >
                        {qa}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Spotlight Shortcuts & Windows Utilities */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <SceneBadge step="05" title="AI SPOTLIGHT & UTILITAS WINDOWS" />
              <h2 style={{ marginTop: 18, marginBottom: 12, fontFamily: FONT_SANS, fontSize: 48, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.025em' }}>
                TANYA CLIPBOARD / OCR &amp; BUKA APP APA SAJA.
              </h2>
              <p style={{ margin: 0, fontSize: 20, color: COLORS.muted, lineHeight: 1.45 }}>
                Tekan <strong style={{ color: COLORS.volt }}>Alt+Space</strong> dari layar mana pun untuk Quick AI,
                sisipkan teks Clipboard atau OCR dalam 1 klik, lalu pilih gaya bicara favoritmu.
              </p>
            </div>

            <div style={{ padding: 20, borderRadius: 8, border: `2px solid ${COLORS.borderSubtle}`, backgroundColor: COLORS.bgCard, boxShadow: '6px 6px 0px #000000', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: COLORS.volt }}>
                4 GLOBAL SHORTCUT KUSTOM
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800 }}>
                {[
                  { k: 'Alt+G', v: 'Toggle Island' },
                  { k: 'Alt+Shift+S', v: 'Capture Area' },
                  { k: 'Alt+Shift+O', v: 'OCR Teks Layar' },
                  { k: 'Alt+Space', v: 'Quick AI Spotlight' },
                ].map((s) => (
                  <div key={s.k} style={{ padding: '8px 10px', borderRadius: 5, border: `1px solid ${COLORS.borderMuted}`, backgroundColor: '#0B0B0A', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: COLORS.ink }}>{s.v}</span>
                    <span style={{ color: COLORS.volt }}>{s.k}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800 }}>
              {['GEMINI', 'GROQ', 'OPENROUTER', 'OPENAI', 'TASK MANAGER', 'SETTINGS'].map((p, i) => (
                <span
                  key={p}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 5,
                    border: `1.5px solid ${i <= 1 ? COLORS.volt : COLORS.borderSubtle}`,
                    backgroundColor: i <= 1 ? '#1B1E0C' : COLORS.bgCard,
                    color: i <= 1 ? COLORS.volt : COLORS.ink,
                  }}
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
