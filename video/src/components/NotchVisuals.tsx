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

export type EyeMode = 'idle' | 'music' | 'hand' | 'drag' | 'peek' | 'happy';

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
  width?: number;
  height?: number;
  gazeX?: number;
  gazeY?: number;
}> = ({ mode, width = 76, height = 32, gazeX = 0, gazeY = 0 }) => {
  const frame = useCurrentFrame();

  // Deterministic smooth blink every ~68 frames
  const blinkCycle = frame % 72;
  const blinkClosed = mode === 'idle' && blinkCycle >= 66 && blinkCycle <= 68;
  const blinkHalf = mode === 'idle' && (blinkCycle === 65 || blinkCycle === 69);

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
    return (
      <svg width={width} height={height} viewBox="0 0 84 36" fill="none">
        <g transform={`translate(0, ${bob * 0.6})`}>
          <path d="M 14 25 V 15 C 14 8, 36 8, 36 15 V 25 Q 25 18 14 25 Z" fill="#39FF88" />
          <path d="M 48 25 V 15 C 48 8, 70 8, 70 15 V 25 Q 59 18 48 25 Z" fill="#39FF88" />
          <circle cx={19.5} cy={13.5} r={1.6} fill="#FFFFFF" />
          <circle cx={53.5} cy={13.5} r={1.6} fill="#FFFFFF" />
        </g>
        <rect x={3} y={28 - eqLeft} width={3} height={eqLeft} rx={1.5} fill="#39FF88" />
        <rect x={78} y={28 - eqRight} width={3} height={eqRight} rx={1.5} fill="#39FF88" />
      </svg>
    );
  }

  // Idle glowing solid Cozmo/Vector eyes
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
  gazeX?: number;
  gazeY?: number;
  width?: number;
  scale?: number;
  expandedContent?: React.ReactNode;
  rightControls?: React.ReactNode;
}> = ({
  headline,
  borderColor = COLORS.chalk,
  headlineColor = COLORS.ink,
  dotColor = COLORS.good,
  eyeMode = 'idle',
  gazeX = 0,
  gazeY = 0,
  width = 520,
  scale = 1,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
          <AnimatedEyes mode={eyeMode} width={66} height={28} gazeX={gazeX} gazeY={gazeY} />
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
