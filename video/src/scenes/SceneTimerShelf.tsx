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

export const SceneTimerShelf: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Part A (0..124): Drop Shelf 2.0 + 1-Click Copy (Ctrl+V)
  // Part B (125..270): 4 Tools Harian (Color Picker, Keep Awake, Notes/Snippets) + Timer & Pengingat
  const isToolsPhase = frame >= 125;
  const fadeOut = interpolate(frame, [255, 270], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const draggingFile = frame >= 8 && frame < 52;
  const dragProgress = interpolate(frame, [10, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shelfSaved = frame >= 52 && frame < 125;
  const copyClicked = frame >= 86;

  // Color Picker + Reminder sub-beats inside Part B
  const pickingColor = frame >= 132 && frame < 195;
  const colorCopied = frame >= 170 && frame < 195;
  const showingReminder = frame >= 195;

  const cursorX = !isToolsPhase
    ? interpolate(frame, [8, 50, 82, 108], [560, 955, 1110, 1110], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [125, 168, 195], [1160, 355, 355], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const cursorY = !isToolsPhase
    ? interpolate(frame, [8, 50, 82, 108], [620, 48, 224, 224], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [125, 168, 195], [460, 390, 390], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const headline = !isToolsPhase
    ? draggingFile && dragProgress > 0.35
      ? 'LEPAS UNTUK SIMPAN'
      : copyClicked
        ? 'DISALIN · SIAP CTRL+V'
        : shelfSaved
          ? 'DISIMPAN KE SHELF'
          : 'SHELF · TARIK FILE'
    : showingReminder
      ? 'PENGINGAT · 14:30 RAPAT TIM'
      : colorCopied
        ? 'WARNA DISALIN · #D4FF00'
        : pickingColor
          ? 'KLIK KIRI WARNA · #D4FF00'
          : 'TOOLS HARIAN AKTIF';

  const colorSwatchAddon = pickingColor ? (
    <div
      style={{
        width: 24,
        height: 24,
        borderRadius: 5,
        border: `2px solid ${COLORS.chalk}`,
        backgroundColor: COLORS.volt,
        flexShrink: 0,
      }}
    />
  ) : undefined;

  const shelfDrawer = shelfSaved ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: COLORS.volt }}>
          DROP SHELF 2.0 · 1-KLIK COPY
        </span>
        <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.good }}>1 ITEM</span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '10px 12px',
          borderRadius: 6,
          border: `2px solid ${COLORS.volt}`,
          backgroundColor: '#0B0B0A',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 4,
              border: `1px solid ${COLORS.borderSubtle}`,
              background: 'linear-gradient(135deg, #D4FF00 0%, #39FF88 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0B0B0A',
              fontFamily: FONT_MONO,
              fontSize: 11,
              fontWeight: 900,
            }}
          >
            IMG
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Desain_Poster.png</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.muted }}>420 KB · FileDropList + Bitmap</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: 4,
              backgroundColor: copyClicked ? COLORS.good : COLORS.volt,
              color: '#0B0B0A',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            {copyClicked ? '✓ Tersalin' : 'Copy'}
          </span>
        </div>
      </div>
    </div>
  ) : undefined;

  const phaseEnter = spring({
    frame: isToolsPhase ? frame - 125 : frame,
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={
            !isToolsPhase
              ? draggingFile && dragProgress > 0.35
                ? 'drag'
                : shelfSaved
                  ? 'happy'
                  : 'idle'
              : showingReminder
                ? 'reminder'
                : colorCopied
                  ? 'happy'
                  : 'idle'
          }
          width={shelfDrawer ? 600 : 580}
          scale={1.15}
          borderColor={showingReminder || colorCopied || copyClicked ? COLORS.volt : COLORS.good}
          headlineColor={showingReminder || colorCopied || copyClicked ? COLORS.volt : COLORS.ink}
          dotColor={showingReminder || copyClicked ? COLORS.good : COLORS.volt}
          leftAddon={colorSwatchAddon}
          expandedContent={shelfDrawer}
        />

        {draggingFile && (
          <div
            style={{
              position: 'absolute',
              left: cursorX - 90,
              top: cursorY + 14,
              zIndex: 55,
              padding: '12px 16px',
              borderRadius: 8,
              border: `2px solid ${COLORS.volt}`,
              backgroundColor: COLORS.bgCard,
              boxShadow: '6px 6px 0px #000000',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              transform: `scale(${interpolate(dragProgress, [0, 1], [1, 0.72])})`,
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 4,
                background: 'linear-gradient(135deg, #D4FF00 0%, #39FF88 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0B0B0A',
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              PNG
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>Desain_Poster.png</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.muted }}>420 KB</div>
            </div>
          </div>
        )}

        {/* Part B Center Stage: Live Color Picker Target Canvas */}
        {isToolsPhase && (
          <div
            style={{
              position: 'absolute',
              top: 155,
              left: 260,
              right: 260,
              height: 410,
              borderRadius: 12,
              border: `2px solid ${COLORS.borderSubtle}`,
              backgroundColor: '#111110',
              boxShadow: '10px 10px 0px #000000',
              padding: 28,
              display: 'grid',
              gridTemplateColumns: '1.15fr 0.85fr',
              gap: 28,
              alignItems: 'center',
              opacity: phaseEnter,
            }}
          >
            <div
              style={{
                height: '100%',
                borderRadius: 10,
                border: `2px solid ${COLORS.borderMuted}`,
                background: 'linear-gradient(135deg, #1B1E0C 0%, #10291B 55%, #181815 100%)',
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: COLORS.muted }}>
                <span>NATIVE WIN32 GETPIXEL</span>
                <span style={{ color: COLORS.volt }}>KLIK KIRI AMBIL WARNA</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                {[
                  { hex: '#D4FF00', active: true },
                  { hex: '#39FF88', active: false },
                  { hex: '#FFB800', active: false },
                  { hex: '#FF4D2E', active: false },
                ].map((c) => (
                  <div
                    key={c.hex}
                    style={{
                      height: 110,
                      borderRadius: 8,
                      backgroundColor: c.hex,
                      border: `3px solid ${c.active && pickingColor ? COLORS.chalk : '#0B0B0A'}`,
                      boxShadow: c.active && pickingColor ? '0 0 24px rgba(212,255,0,0.45)' : 'none',
                      display: 'flex',
                      alignItems: 'flex-end',
                      padding: 10,
                    }}
                  >
                    <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 900, color: '#0B0B0A' }}>
                      {c.hex}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                height: '100%',
                borderRadius: 10,
                border: `2px solid ${COLORS.borderMuted}`,
                backgroundColor: '#0B0B0A',
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: COLORS.good }}>
                STATUS HARIAN
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 10,
                    border: `2px solid ${COLORS.chalk}`,
                    backgroundColor: COLORS.volt,
                  }}
                />
                <div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 28, fontWeight: 900, color: COLORS.ink }}>
                    #D4FF00
                  </div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 14, color: COLORS.muted }}>
                    rgb(212, 255, 0) · Tersalin
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 6, border: `1.5px solid ${COLORS.good}`, backgroundColor: '#10291B', fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: COLORS.good }}>
                <span>KEEP AWAKE</span>
                <span>LAYAR NYALA · AKTIF</span>
              </div>
            </div>
          </div>
        )}

        {(!isToolsPhase || pickingColor) && (
          <AnimatedCursor
            x={cursorX}
            y={cursorY}
            clicking={(frame >= 84 && frame <= 90) || (frame >= 168 && frame <= 174)}
            label={
              draggingFile
                ? 'TARIK KE KAPSUL'
                : pickingColor
                  ? '#D4FF00'
                  : undefined
            }
          />
        )}

        {/* Bottom Bento Showcase */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 78,
            display: 'grid',
            gridTemplateColumns: '1fr 1.15fr',
            gap: 44,
            alignItems: 'end',
            opacity: phaseEnter,
          }}
        >
          <div>
            <SceneBadge
              step="05"
              title={isToolsPhase ? '4 TOOLS HARIAN & PENGINGAT' : 'DROP SHELF 2.0 · 1-KLIK COPY'}
            />
            <h2
              style={{
                marginTop: 20,
                marginBottom: 14,
                fontFamily: FONT_SANS,
                fontSize: 50,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: '-0.025em',
              }}
            >
              {isToolsPhase
                ? 'COLOR PICKER, KEEP AWAKE & PENGINGAT JAM.'
                : 'TARIK FILE KE KAPSUL, COPY & TEMPEL LANGSUNG.'}
            </h2>
            <p style={{ margin: 0, fontSize: 21, color: COLORS.muted, lineHeight: 1.45 }}>
              {isToolsPhase
                ? 'Ambil kode warna layar native Win32, tahan laptop agar tidak sleep, simpan catatan/snippet, dan gabungkan Timer Fokus dengan Pengingat Jam.'
                : 'Taruh foto, file, atau link di Shelf lalu klik Copy untuk langsung Ctrl+V ke WhatsApp, Discord, Word, atau Explorer.'}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[
              { title: 'Screen Color Picker', value: '#D4FF00 · RGB', accent: COLORS.volt, active: pickingColor },
              { title: 'Keep Awake', value: 'LAYAR AKTIF', accent: COLORS.good, active: isToolsPhase },
              { title: 'Timer & Pengingat', value: '25:00 · 14:30', accent: COLORS.volt, active: showingReminder },
              { title: 'Drop Shelf & Snippets', value: '1-KLIK COPY', accent: COLORS.good, active: !isToolsPhase },
            ].map((card) => (
              <div
                key={card.title}
                style={{
                  padding: '20px 22px',
                  borderRadius: 8,
                  border: `2.5px solid ${card.active ? card.accent : COLORS.borderSubtle}`,
                  backgroundColor: card.active ? '#181814' : COLORS.bgCard,
                  boxShadow: '6px 6px 0px #000000',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 800, color: COLORS.ink }}>{card.title}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: card.accent }}>
                  {card.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
