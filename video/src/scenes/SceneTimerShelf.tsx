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

  const isShelfPhase = frame >= 74;
  const fadeOut = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Part A: Timer Focus (frames 0..73)
  const timerTabOpen = frame < 36;
  const selected15m = frame >= 15;
  const isClicking15m = frame >= 14 && frame <= 20;
  const isClickingMulai = frame >= 31 && frame <= 36;

  const countdownSec = frame < 38 ? 15 * 60 : Math.max(15 * 60 - Math.floor((frame - 38) / 10), 14 * 60 + 57);
  const mm = String(Math.floor(countdownSec / 60)).padStart(2, '0');
  const ss = String(countdownSec % 60).padStart(2, '0');

  // Part B: Drop Shelf (frames 74..150)
  const draggingFile = frame >= 76 && frame < 110;
  const dragProgress = interpolate(frame, [78, 108], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shelfSaved = frame >= 110;

  const cursorX = !isShelfPhase
    ? interpolate(frame, [0, 16, 33], [1160, 885, 1078], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [74, 108, 130], [580, 955, 1140], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const cursorY = !isShelfPhase
    ? interpolate(frame, [0, 16, 33], [360, 185, 250], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [74, 108, 130], [600, 48, 220], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const headline = !isShelfPhase
    ? timerTabOpen
      ? 'GESTRY · TIMER FOKUS'
      : `TIMER ${mm}:${ss}`
    : draggingFile && dragProgress > 0.35
      ? 'LEPAS UNTUK SIMPAN'
      : shelfSaved
        ? 'DISIMPAN KE SHELF'
        : 'SHELF (1 ITEM)';

  const expandedContent = timerTabOpen ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 900, color: COLORS.volt }}>
          {selected15m ? '15:00' : '25:00'}
        </span>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 12,
            padding: '4px 10px',
            borderRadius: 4,
            border: `1px solid ${COLORS.borderSubtle}`,
            backgroundColor: '#0B0B0A',
            color: COLORS.muted,
          }}
        >
          SIAP
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {[5, 15, 25, 45].map((m) => {
          const active = (selected15m && m === 15) || (!selected15m && m === 25);
          return (
            <div
              key={m}
              style={{
                textAlign: 'center',
                padding: '7px 0',
                borderRadius: 5,
                border: `2px solid ${active ? COLORS.volt : COLORS.borderSubtle}`,
                backgroundColor: active ? '#1E1E1B' : '#0B0B0A',
                color: active ? COLORS.volt : COLORS.muted,
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 800,
              }}
            >
              {m}m
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <div
          style={{
            padding: '8px 20px',
            borderRadius: 5,
            backgroundColor: COLORS.volt,
            color: '#0B0B0A',
            fontWeight: 900,
            fontSize: 14,
          }}
        >
          Mulai
        </div>
      </div>
    </div>
  ) : shelfSaved ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: COLORS.volt }}>
          DROP SHELF · FOTO &amp; FILE TERSIMPAN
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
          {/* Mini preview thumbnail */}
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
            <div style={{ fontSize: 15, fontWeight: 800 }}>poster-desain.png</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.muted }}>420 KB · D:\Kerja</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <span
            style={{
              padding: '5px 10px',
              borderRadius: 4,
              backgroundColor: COLORS.volt,
              color: '#0B0B0A',
              fontSize: 12,
              fontWeight: 900,
            }}
          >
            Buka
          </span>
        </div>
      </div>
    </div>
  ) : undefined;

  const phaseEnter = spring({
    frame: isShelfPhase ? frame - 74 : frame,
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  return (
    <DesktopBackdropGrid>
      <div style={{ width: '100%', height: '100%', opacity: fadeOut }}>
        <TopDynamicIsland
          headline={headline}
          eyeMode={
            isShelfPhase
              ? draggingFile && dragProgress > 0.35
                ? 'drag'
                : shelfSaved
                  ? 'happy'
                  : 'idle'
              : 'idle'
          }
          width={expandedContent ? 580 : 540}
          scale={1.15}
          borderColor={COLORS.volt}
          headlineColor={COLORS.volt}
          dotColor={shelfSaved || !timerTabOpen ? COLORS.volt : COLORS.good}
          expandedContent={expandedContent}
        />

        {/* Dragged Photo File Card following cursor up into the notch */}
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
              <div style={{ fontSize: 15, fontWeight: 800 }}>poster-desain.png</div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.muted }}>420 KB</div>
            </div>
          </div>
        )}

        <AnimatedCursor
          x={cursorX}
          y={cursorY}
          clicking={isClicking15m || isClickingMulai}
          label={draggingFile ? 'TARIK KE KAPSUL' : undefined}
        />

        {/* Bottom Feature Callout */}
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
            opacity: phaseEnter,
          }}
        >
          <div style={{ maxWidth: 880 }}>
            <SceneBadge
              step="03"
              title={isShelfPhase ? 'DROP SHELF · SIMPAN FILE & FOTO' : 'TIMER FOKUS KUSTOM'}
            />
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
              {isShelfPhase
                ? 'TARIK FOTO, FILE & LINK KE ATAS KAPSUL.'
                : 'TIMER KUSTOM LANGSUNG JADI BAR HITUNG MUNDUR.'}
            </h2>
            <p style={{ margin: 0, fontSize: 23, color: COLORS.muted, lineHeight: 1.45 }}>
              {isShelfPhase
                ? 'Lepaskan file dari Windows File Explorer tepat di kapsul Dynamic Island. Tersimpan dengan preview foto untuk dibuka ulang satu klik.'
                : 'Pilih preset 5m, 15m, 25m, atau isi durasi sesukamu. Kapsul otomatis menampilkan sisa waktu fokus secara real-time.'}
            </p>
          </div>
        </div>
      </div>
    </DesktopBackdropGrid>
  );
};
