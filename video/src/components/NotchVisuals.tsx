import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const COLORS = {
  bg: '#0B0B0A',
  bgPanel: '#111110',
  bgCard: '#141412',
  bgInner: '#181815',
  borderMuted: '#2C2C27',
  borderSubtle: '#383732',
  ink: '#F5F2EB',
  muted: '#B5B0A4',
  volt: '#D4FF00',
  good: '#39FF88',
  warn: '#FFB800',
  danger: '#FF4D2E',
  chalk: '#F2EFE9',
};

export const FONT_SANS =
  '"Space Grotesk", "Segoe UI", "Inter", system-ui, -apple-system, sans-serif';
export const FONT_MONO =
  '"JetBrains Mono", "Cascadia Code", "Consolas", monospace';

export type EyeStyleId = 'neo' | 'pill' | 'visor';

export type EyeMode =
  | 'idle'
  | 'music'
  | 'hand'
  | 'drag'
  | 'peek'
  | 'happy'
  | 'charging'
  | 'battery_unplug'
  | 'battery_low'
  | 'bluetooth'
  | 'wifi_on'
  | 'wifi_off'
  | 'volume'
  | 'reminder'
  | 'thinking';

export const GestryLogoSvg: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <rect x="4" y="4" width="30" height="30" fill="#000000" />
    <rect
      x="1.5"
      y="1.5"
      width="30"
      height="30"
      fill="#D4FF00"
      stroke="#F2EFE9"
      strokeWidth="2.2"
    />
    <rect x="6" y="8.5" width="21" height="16" fill="#0B0B0A" />
    <rect x="9" y="13" width="5.5" height="7" fill="#D4FF00" />
    <rect x="18.5" y="13" width="5.5" height="7" fill="#D4FF00" />
    <circle cx="10.8" cy="14.9" r="1" fill="#FFFFFF" />
    <circle cx="20.3" cy="14.9" r="1" fill="#FFFFFF" />
  </svg>
);

export const AnimatedEyes: React.FC<{
  mode: EyeMode;
  eyeStyle?: EyeStyleId;
  width?: number;
  height?: number;
  gazeX?: number;
  gazeY?: number;
}> = ({ mode, eyeStyle = 'neo', width = 76, height = 32, gazeX = 0, gazeY = 0 }) => {
  const frame = useCurrentFrame();

  const blinkCycle = frame % 72;
  const blinkClosed = mode === 'idle' && blinkCycle >= 66 && blinkCycle <= 68;
  const blinkHalf = mode === 'idle' && (blinkCycle === 65 || blinkCycle === 69);

  const animTick = Math.floor(frame / 7) % 8;
  const bob = Math.sin(frame * 0.28) * 1.8;
  const eqLeft = 10 + Math.abs(Math.sin(frame * 0.35)) * 9;
  const eqRight = 10 + Math.abs(Math.cos(frame * 0.42)) * 9;

  if (mode === 'peek') {
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${gazeX * 4}, 0)`}>
          <rect x={14} y={11} width={22} height={18} rx={4.5} fill="#FFB800" />
          <rect x={48} y={11} width={22} height={18} rx={4.5} fill="#FFB800" />
          <circle cx={19.5} cy={16} r={1.8} fill="#FFFFFF" />
          <circle cx={53.5} cy={16} r={1.8} fill="#FFFFFF" />
          <polygon points="12,5 38,13 38,17 12,9" fill="#FF4D2E" />
          <polygon points="72,5 46,13 46,17 72,9" fill="#FF4D2E" />
        </g>
      </svg>
    );
  }

  if (mode === 'drag') {
    const bounce = Math.sin(frame * 0.5) > 0 ? -2 : 0;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bounce})`}>
          <rect x={13} y={5} width={23} height={26} rx={6} fill="#D4FF00" />
          <rect x={48} y={5} width={23} height={26} rx={6} fill="#D4FF00" />
          <circle cx={18.5} cy={10} r={1.8} fill="#FFFFFF" />
          <circle cx={22} cy={14} r={1.1} fill="#FFFFFF" opacity={0.85} />
          <circle cx={53.5} cy={10} r={1.8} fill="#FFFFFF" />
          <circle cx={57} cy={14} r={1.1} fill="#FFFFFF" opacity={0.85} />
        </g>
      </svg>
    );
  }

  if (mode === 'charging') {
    const bounce = animTick % 2 === 1 ? -2 : 0;
    const boltPulse = animTick % 2 === 0 ? 1 : 0.72;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bounce})`}>
          <path
            d="M 11 23 Q 21 8 31 23"
            stroke="#D4FF00"
            strokeWidth={4.5}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 53 23 Q 63 8 73 23"
            stroke="#D4FF00"
            strokeWidth={4.5}
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <polygon
          points="44,4 36,18 42,18 39,31 49,15 43,15"
          fill="#39FF88"
          opacity={boltPulse}
        />
      </svg>
    );
  }

  if (mode === 'battery_unplug') {
    const droop = animTick % 2 === 1 ? 1.5 : 0;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${droop})`}>
          <rect x={14} y={11} width={22} height={16} rx={4.5} fill="#FFB800" />
          <rect x={48} y={11} width={22} height={16} rx={4.5} fill="#FFB800" />
          <circle cx={19.5} cy={16} r={1.8} fill="#FFFFFF" />
          <circle cx={53.5} cy={16} r={1.8} fill="#FFFFFF" />
          <polygon points="12,11 36,5 36,9 12,15" fill="#0B0B0A" />
          <polygon points="72,11 48,5 48,9 72,15" fill="#0B0B0A" />
        </g>
      </svg>
    );
  }

  if (mode === 'battery_low') {
    const blinkWarn = animTick % 2 === 0 ? 1 : 0.35;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <rect x={13} y={17} width={22} height={7} rx={3} fill="#FF4D2E" />
        <rect x={49} y={17} width={22} height={7} rx={3} fill="#FF4D2E" />
        <polygon points="12,11 36,15 36,18 12,14" fill="#FFB800" />
        <polygon points="72,11 48,15 48,18 72,14" fill="#FFB800" />
        <circle cx={42} cy={8} r={2.8} fill="#FF4D2E" opacity={blinkWarn} />
      </svg>
    );
  }

  if (mode === 'bluetooth') {
    const wave1 = animTick % 2 === 0 ? 0.95 : 0.4;
    const wave2 = animTick % 2 === 1 ? 0.95 : 0.35;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <path
          d="M 16 23 Q 25 9 34 23"
          stroke="#39FF88"
          strokeWidth={4.2}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 50 23 Q 59 9 68 23"
          stroke="#39FF88"
          strokeWidth={4.2}
          strokeLinecap="round"
          fill="none"
        />
        <path d="M 9 11 Q 4 18 9 25" stroke="#39FF88" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={wave1} />
        <path d="M 4 8 Q -1 18 4 28" stroke="#D4FF00" strokeWidth={2} strokeLinecap="round" fill="none" opacity={wave2} />
        <path d="M 75 11 Q 80 18 75 25" stroke="#39FF88" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={wave1} />
        <path d="M 80 8 Q 85 18 80 28" stroke="#D4FF00" strokeWidth={2} strokeLinecap="round" fill="none" opacity={wave2} />
      </svg>
    );
  }

  if (mode === 'wifi_on') {
    const pulseInner = animTick % 3 !== 0 ? 0.95 : 0.4;
    const pulseOuter = animTick % 3 === 2 ? 0.95 : 0.35;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <rect x={14} y={11} width={21} height={19} rx={5} fill="#39FF88" />
        <rect x={49} y={11} width={21} height={19} rx={5} fill="#39FF88" />
        <circle cx={19.5} cy={16} r={1.8} fill="#FFFFFF" />
        <circle cx={23} cy={20} r={1.1} fill="#FFFFFF" opacity={0.85} />
        <circle cx={54.5} cy={16} r={1.8} fill="#FFFFFF" />
        <circle cx={58} cy={20} r={1.1} fill="#FFFFFF" opacity={0.85} />
        <path d="M 35 7 Q 42 2 49 7" stroke="#D4FF00" strokeWidth={2.3} strokeLinecap="round" fill="none" opacity={pulseInner} />
        <path d="M 31 3.5 Q 42 -2.5 53 3.5" stroke="#39FF88" strokeWidth={2} strokeLinecap="round" fill="none" opacity={pulseOuter} />
      </svg>
    );
  }

  if (mode === 'wifi_off') {
    const shake = animTick % 2 === 0 ? -1.5 : 1.5;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${shake}, 0)`}>
          <line x1={15} y1={10} x2={33} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
          <line x1={33} y1={10} x2={15} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
          <line x1={51} y1={10} x2={69} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
          <line x1={69} y1={10} x2={51} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (mode === 'volume') {
    const barH = animTick % 2 === 0 ? 15 : 9;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <rect x={14} y={10} width={21} height={16} rx={4.5} fill="#D4FF00" />
        <rect x={49} y={10} width={21} height={16} rx={4.5} fill="#D4FF00" />
        <circle cx={19.5} cy={15} r={1.8} fill="#FFFFFF" />
        <circle cx={54.5} cy={15} r={1.8} fill="#FFFFFF" />
        <rect x={4} y={26 - barH} width={3.5} height={barH} rx={1.5} fill="#D4FF00" />
        <rect x={76.5} y={26 - barH} width={3.5} height={barH} rx={1.5} fill="#D4FF00" />
      </svg>
    );
  }

  if (mode === 'reminder') {
    const bounce = animTick % 2 === 1 ? -2.5 : 0;
    const leftSparkle = animTick % 2 === 0;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bounce})`}>
          <rect x={14} y={7} width={22} height={21} rx={5.5} fill="#D4FF00" />
          <rect x={48} y={7} width={22} height={21} rx={5.5} fill="#D4FF00" />
          <circle cx={19.5} cy={12} r={1.8} fill="#FFFFFF" />
          <circle cx={53.5} cy={12} r={1.8} fill="#FFFFFF" />
        </g>
        <polygon
          points={leftSparkle ? '6,6 9,11 6,16 3,11' : '78,6 81,11 78,16 75,11'}
          fill="#39FF88"
        />
        <polygon
          points={leftSparkle ? '78,18 80,22 78,26 76,22' : '6,18 8,22 6,26 4,22'}
          fill="#F5F2EB"
          opacity={0.9}
        />
      </svg>
    );
  }

  if (mode === 'thinking') {
    const lookLeft = Math.floor(animTick / 2) % 2 === 0;
    const shiftX = lookLeft ? -5 : 5;
    const activeDot = animTick % 3;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${shiftX}, -2)`}>
          <rect x={14} y={7} width={22} height={19} rx={5} fill="#F5F2EB" />
          <rect x={48} y={7} width={22} height={19} rx={5} fill="#F5F2EB" />
          <circle cx={19.5} cy={12} r={1.8} fill="#FFFFFF" />
          <circle cx={53.5} cy={12} r={1.8} fill="#FFFFFF" />
        </g>
        {[35, 42, 49].map((cx, i) => (
          <circle
            key={cx}
            cx={cx}
            cy={32}
            r={1.8}
            fill={i === activeDot ? '#D4FF00' : '#4E4D45'}
          />
        ))}
      </svg>
    );
  }

  if (mode === 'hand') {
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${gazeX * 5}, ${gazeY * 2.5})`}>
          <rect x={13} y={13} width={24} height={10} rx={3} fill="#D4FF00" />
          <rect x={47} y={13} width={24} height={10} rx={3} fill="#D4FF00" />
          <circle cx={18.5} cy={17} r={1.6} fill="#FFFFFF" />
          <circle cx={52.5} cy={17} r={1.6} fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  if (mode === 'happy') {
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bob * 0.7})`}>
          <path
            d="M 14 24 Q 25 8 36 24"
            stroke="#D4FF00"
            strokeWidth={4.5}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 48 24 Q 59 8 70 24"
            stroke="#D4FF00"
            strokeWidth={4.5}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
    );
  }

  if (mode === 'music') {
    if (eyeStyle === 'visor') {
      return (
        <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
          <g transform={`translate(0, ${bob * 0.5})`}>
            <rect x={7} y={7} width={70} height={22} rx={6} fill="#171715" stroke="#39FF88" strokeWidth={1.8} />
            <rect x={41} y={11} width={2} height={14} fill="#263329" />
            <rect x={13} y={13} width={22} height={10} rx={2} fill="#39FF88" />
            <rect x={49} y={13} width={22} height={10} rx={2} fill="#39FF88" />
            <rect x={15} y={15} width={18} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
            <rect x={51} y={15} width={18} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
          </g>
          <rect x={2} y={28 - eqLeft} width={3} height={eqLeft} rx={1.5} fill="#39FF88" />
          <rect x={79} y={28 - eqRight} width={3} height={eqRight} rx={1.5} fill="#39FF88" />
        </svg>
      );
    }
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bob * 0.6})`}>
          <path d="M 14 25 V 15 C 14 8, 36 8, 36 15 V 25 Q 25 18 14 25 Z" fill="#39FF88" />
          <path d="M 48 25 V 15 C 48 8, 70 8, 70 15 V 25 Q 59 18 48 25 Z" fill="#39FF88" />
          <circle cx={19.5} cy={13.5} r={1.6} fill="#FFFFFF" />
          <circle cx={53.5} cy={13.5} r={1.6} fill="#FFFFFF" />
          {eyeStyle === 'pill' && (
            <>
              <rect x={6} y={25} width={6.5} height={3} rx={1.5} fill="#FF8FA3" opacity={0.72} />
              <rect x={71.5} y={25} width={6.5} height={3} rx={1.5} fill="#FF8FA3" opacity={0.72} />
            </>
          )}
        </g>
        <rect x={3} y={28 - eqLeft} width={3} height={eqLeft} rx={1.5} fill="#39FF88" />
        <rect x={78} y={28 - eqRight} width={3} height={eqRight} rx={1.5} fill="#39FF88" />
      </svg>
    );
  }

  // Idle eyes matching real desktop GestryEyes styles (neo / pill / visor)
  if (eyeStyle === 'pill') {
    const h = blinkClosed ? 3 : blinkHalf ? 12 : 28;
    const y = 4 + (28 - h) / 2;
    const rx = blinkClosed ? 1.5 : blinkHalf ? 5 : 11;
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${gazeX * 5}, ${gazeY * 2.5})`}>
          <rect x={14} y={y} width={22} height={h} rx={rx} fill="#FFF4DF" />
          <rect x={48} y={y} width={22} height={h} rx={rx} fill="#FFF4DF" />
          {!blinkClosed && !blinkHalf && (
            <>
              <circle cx={19.5} cy={y + 5} r={1.8} fill="#FFFFFF" />
              <circle cx={23} cy={y + 9} r={1.1} fill="#FFFFFF" opacity={0.85} />
              <circle cx={53.5} cy={y + 5} r={1.8} fill="#FFFFFF" />
              <circle cx={57} cy={y + 9} r={1.1} fill="#FFFFFF" opacity={0.85} />
            </>
          )}
          <rect x={5} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.72} />
          <rect x={72} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.72} />
        </g>
      </svg>
    );
  }

  if (eyeStyle === 'visor') {
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(${gazeX * 5}, ${gazeY * 2.5})`}>
          <rect x={5} y={7} width={74} height={22} rx={6} fill="#171715" stroke="#66635A" strokeWidth={2} />
          <rect x={41} y={11} width={2} height={14} fill="#2E2D28" />
          {blinkClosed ? (
            <rect x={12} y={17} width={60} height={2.2} rx={1} fill="#D4FF00" opacity={0.85} />
          ) : blinkHalf ? (
            <>
              <rect x={12} y={15.5} width={24} height={5} rx={1.5} fill="#D4FF00" />
              <rect x={48} y={15.5} width={24} height={5} rx={1.5} fill="#D4FF00" />
            </>
          ) : (
            <>
              <rect x={12} y={13} width={24} height={10} rx={2} fill="#D4FF00" />
              <rect x={48} y={13} width={24} height={10} rx={2} fill="#D4FF00" />
              <rect x={14} y={15} width={20} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
              <rect x={50} y={15} width={20} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Neo Block default
  const h = blinkClosed ? 3 : blinkHalf ? 9 : 20;
  const y = 8 + (20 - h) / 2;
  const rx = blinkClosed ? 1.5 : blinkHalf ? 2.5 : 5;

  return (
    <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
      <g transform={`translate(${gazeX * 5}, ${gazeY * 2.5})`}>
        <rect x={14} y={y} width={22} height={h} rx={rx} fill="#F5F2EB" />
        <rect x={48} y={y} width={22} height={h} rx={rx} fill="#F5F2EB" />
        {!blinkClosed && !blinkHalf && (
          <>
            <circle cx={19.5} cy={y + 5} r={1.8} fill="#FFFFFF" />
            <circle cx={53.5} cy={y + 5} r={1.8} fill="#FFFFFF" />
          </>
        )}
      </g>
    </svg>
  );
};

export const TopDynamicIsland: React.FC<{
  headline: string;
  borderColor?: string;
  headlineColor?: string;
  dotColor?: string;
  eyeMode?: EyeMode;
  eyeStyle?: EyeStyleId;
  gazeX?: number;
  gazeY?: number;
  width?: number;
  scale?: number;
  leftAddon?: React.ReactNode;
  inlineVolume?: number;
  expandedContent?: React.ReactNode;
  rightControls?: React.ReactNode;
}> = ({
  headline,
  borderColor = COLORS.chalk,
  headlineColor = COLORS.ink,
  dotColor = COLORS.good,
  eyeMode = 'idle',
  eyeStyle = 'neo',
  gazeX = 0,
  gazeY = 0,
  width = 520,
  scale = 1,
  leftAddon,
  inlineVolume,
  expandedContent,
  rightControls,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: '50%',
        transform: `translateX(-50%) scale(${scale})`,
        transformOrigin: 'top center',
        width,
        backgroundColor: COLORS.bgPanel,
        borderLeft: `3px solid ${borderColor}`,
        borderRight: `3px solid ${borderColor}`,
        borderBottom: `3px solid ${borderColor}`,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        boxShadow: '8px 8px 0px #000000',
        overflow: 'hidden',
        zIndex: 40,
        fontFamily: FONT_SANS,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          padding: '12px 18px',
          minHeight: 64,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <AnimatedEyes
            mode={eyeMode}
            eyeStyle={eyeStyle}
            width={66}
            height={28}
            gazeX={gazeX}
            gazeY={gazeY}
          />
          {leftAddon}
          {typeof inlineVolume === 'number' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 800,
                  color: COLORS.volt,
                  flexShrink: 0,
                }}
              >
                VOL {inlineVolume}%
              </span>
              <div
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: '#1E1E1B',
                  border: '1px solid #383732',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, inlineVolume))}%`,
                    height: '100%',
                    backgroundColor: COLORS.volt,
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: '0.04em',
                color: headlineColor,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {headline}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          {rightControls}
          <div
            style={{
              width: 12,
              height: 12,
              backgroundColor: dotColor,
              border: '2px solid #0B0B0A',
            }}
          />
        </div>
      </div>

      {expandedContent && (
        <div
          style={{
            borderTop: '2px solid #272723',
            padding: '14px 18px 18px',
          }}
        >
          {expandedContent}
        </div>
      )}
    </div>
  );
};

export const AnimatedCursor: React.FC<{
  x: number;
  y: number;
  clicking?: boolean;
  label?: string;
}> = ({ x, y, clicking = false, label }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 60,
        pointerEvents: 'none',
        transform: `scale(${clicking ? 0.88 : 1})`,
      }}
    >
      {clicking && (
        <div
          style={{
            position: 'absolute',
            left: -12,
            top: -12,
            width: 34,
            height: 34,
            borderRadius: 999,
            border: `3px solid ${COLORS.volt}`,
            opacity: 0.85,
          }}
        />
      )}
      <svg width="32" height="34" viewBox="0 0 28 30" fill="none">
        <path
          d="M3 2L24 14.5L13.8 17L9.8 26.5L3 2Z"
          fill="#F5F2EB"
          stroke="#0B0B0A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
      {label && (
        <div
          style={{
            marginTop: 4,
            marginLeft: 18,
            padding: '4px 9px',
            backgroundColor: COLORS.volt,
            color: '#0B0B0A',
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 800,
            borderRadius: 4,
            border: '2px solid #0B0B0A',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export const DesktopBackdropGrid: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      backgroundColor: COLORS.bg,
      backgroundImage:
        'radial-gradient(circle at 50% 0%, #1C1C17 0%, #0B0B0A 68%), linear-gradient(to right, rgba(242,239,233,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(242,239,233,0.03) 1px, transparent 1px)',
      backgroundSize: '100% 100%, 48px 48px, 48px 48px',
      overflow: 'hidden',
      color: COLORS.ink,
      fontFamily: FONT_SANS,
    }}
  >
    {children}
  </div>
);

export const SceneBadge: React.FC<{ step: string; title: string }> = ({ step, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });
  const ty = interpolate(enter, [0, 1], [16, 0]);

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 14px',
        borderRadius: 6,
        border: `2px solid ${COLORS.borderSubtle}`,
        backgroundColor: COLORS.bgCard,
        fontFamily: FONT_MONO,
        fontSize: 15,
        fontWeight: 800,
        color: COLORS.volt,
        opacity: enter,
        transform: `translateY(${ty}px)`,
      }}
    >
      <span
        style={{
          padding: '2px 8px',
          backgroundColor: COLORS.volt,
          color: '#0B0B0A',
          borderRadius: 3,
        }}
      >
        {step}
      </span>
      <span style={{ color: COLORS.ink }}>{title}</span>
    </div>
  );
};
