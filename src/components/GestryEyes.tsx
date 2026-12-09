import { useEffect, useRef, useState } from 'react';
import type { CompanionState, EyeStyleId } from '../core/types';

export type EyeMood = CompanionState;

export type EyeEventReaction =
  | 'charging'
  | 'battery_unplug'
  | 'battery_low'
  | 'bluetooth'
  | 'wifi_on'
  | 'wifi_off'
  | 'volume'
  | 'reminder';

interface GestryEyesProps {
  mood: EyeMood;
  eventReaction?: EyeEventReaction | null;
  gazeX?: number;
  gazeY?: number;
  peekDirection?: number;
  calmMode?: boolean;
  handDetected?: boolean;
  isPlayingMusic?: boolean;
  isThinking?: boolean;
  isHovered?: boolean;
  isDragHover?: boolean;
  interactive?: boolean;
  eyeStyle?: EyeStyleId;
  onPoke?: () => void;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function GestryEyes({
  mood,
  eventReaction = null,
  gazeX = 0,
  gazeY = 0,
  peekDirection = 1,
  calmMode = false,
  handDetected = false,
  isPlayingMusic = false,
  isThinking = false,
  isHovered = false,
  isDragHover = false,
  interactive = false,
  eyeStyle = 'neo',
  onPoke,
  size = 'sm',
}: GestryEyesProps) {
  const [blinkPhase, setBlinkPhase] = useState<0 | 1 | 2>(0);
  const [saccade, setSaccade] = useState({ x: 0, y: 0 });
  const [animTick, setAnimTick] = useState(0);
  const [pokeReaction, setPokeReaction] = useState<'wink' | 'happy' | 'curious' | null>(null);
  const [idleQuirk, setIdleQuirk] = useState<'wink' | 'happy' | 'curious' | 'sleepy' | null>(null);

  const nextPokeRef = useRef<'wink' | 'happy' | 'curious'>('wink');
  const nextQuirkIdxRef = useRef(0);
  const pokeTimerRef = useRef<number | null>(null);

  const skipBlink =
    mood === 'away' ||
    mood === 'paused' ||
    mood === 'focus_break' ||
    mood === 'gesture' ||
    isDragHover ||
    Boolean(eventReaction) ||
    pokeReaction !== null ||
    idleQuirk !== null;

  // Smooth 2-step blink + occasional double blink
  useEffect(() => {
    if (skipBlink) {
      setBlinkPhase(0);
      return;
    }

    const timers: number[] = [];
    let cancelled = false;

    const addTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    };

    const runSingleBlink = (onDone: () => void) => {
      if (cancelled) return;
      setBlinkPhase(1);
      addTimer(() => {
        if (cancelled) return;
        setBlinkPhase(2);
        addTimer(() => {
          if (cancelled) return;
          setBlinkPhase(1);
          addTimer(() => {
            if (cancelled) return;
            setBlinkPhase(0);
            onDone();
          }, 45);
        }, 85);
      }, 45);
    };

    const scheduleNext = () => {
      const delay = calmMode ? 4800 + Math.random() * 2600 : 2500 + Math.random() * 2900;
      addTimer(() => {
        runSingleBlink(() => {
          if (cancelled) return;
          if (!calmMode && Math.random() < 0.25) {
            addTimer(() => {
              runSingleBlink(scheduleNext);
            }, 150);
          } else {
            scheduleNext();
          }
        });
      }, delay);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [skipBlink, calmMode]);

  // Spontaneous idle saccades (natural subtle glances)
  const canSaccade =
    mood === 'idle' &&
    !calmMode &&
    !isHovered &&
    !isDragHover &&
    !isThinking &&
    !handDetected &&
    !eventReaction &&
    pokeReaction === null &&
    idleQuirk === null;

  useEffect(() => {
    if (!canSaccade) {
      setSaccade({ x: 0, y: 0 });
      return;
    }

    const timers: number[] = [];
    let cancelled = false;

    const scheduleSaccade = () => {
      const waitMs = 3500 + Math.random() * 3000;
      const t1 = window.setTimeout(() => {
        if (cancelled) return;
        const xChoices = [-5, -3, 3, 5];
        const yChoices = [-2, 0, 2];
        const nx = xChoices[Math.floor(Math.random() * xChoices.length)];
        const ny = yChoices[Math.floor(Math.random() * yChoices.length)];
        setSaccade({ x: nx, y: ny });

        const holdMs = 650 + Math.random() * 500;
        const t2 = window.setTimeout(() => {
          if (cancelled) return;
          setSaccade({ x: 0, y: 0 });
          scheduleSaccade();
        }, holdMs);
        timers.push(t2);
      }, waitMs);
      timers.push(t1);
    };

    scheduleSaccade();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [canSaccade]);

  // Spontaneous idle micro-personality (wink, curious glance, warm arch, late-night sleepy)
  const canQuirk =
    mood === 'idle' &&
    !calmMode &&
    !isHovered &&
    !isDragHover &&
    !isThinking &&
    !handDetected &&
    !isPlayingMusic &&
    !eventReaction &&
    pokeReaction === null;

  useEffect(() => {
    if (!canQuirk) {
      setIdleQuirk(null);
      return;
    }

    const timers: number[] = [];
    let cancelled = false;

    const scheduleQuirk = () => {
      const waitMs = 11_000 + Math.random() * 7_000;
      const t1 = window.setTimeout(() => {
        if (cancelled) return;
        const hour = new Date().getHours();
        const pool: ('wink' | 'happy' | 'curious' | 'sleepy')[] =
          hour >= 23 || hour < 5
            ? ['sleepy', 'curious', 'wink', 'sleepy', 'happy']
            : ['curious', 'wink', 'happy'];
        const chosen = pool[nextQuirkIdxRef.current % pool.length];
        nextQuirkIdxRef.current += 1;
        setIdleQuirk(chosen);

        const t2 = window.setTimeout(() => {
          if (cancelled) return;
          setIdleQuirk(null);
          scheduleQuirk();
        }, 1700);
        timers.push(t2);
      }, waitMs);
      timers.push(t1);
    };

    scheduleQuirk();
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [canQuirk]);

  // Lightweight animation tick active only when an animated state is shown
  const needsAnimTick =
    isPlayingMusic ||
    isThinking ||
    mood === 'away' ||
    mood === 'gesture' ||
    mood === 'focus_break' ||
    isDragHover ||
    Boolean(eventReaction) ||
    pokeReaction !== null ||
    idleQuirk !== null;

  useEffect(() => {
    if (!needsAnimTick) {
      setAnimTick(0);
      return;
    }
    const id = window.setInterval(() => {
      setAnimTick((prev) => (prev + 1) % 8);
    }, 260);
    return () => window.clearInterval(id);
  }, [needsAnimTick]);

  useEffect(() => {
    return () => {
      if (pokeTimerRef.current !== null) {
        window.clearTimeout(pokeTimerRef.current);
      }
    };
  }, []);

  const triggerPoke = (e?: React.MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    if (!interactive) return;
    const reaction = nextPokeRef.current;
    nextPokeRef.current =
      reaction === 'wink' ? 'happy' : reaction === 'happy' ? 'curious' : 'wink';
    setPokeReaction(reaction);
    onPoke?.();
    if (pokeTimerRef.current !== null) {
      window.clearTimeout(pokeTimerRef.current);
    }
    pokeTimerRef.current = window.setTimeout(() => {
      setPokeReaction(null);
      pokeTimerRef.current = null;
    }, 850);
  };

  const dimensions =
    size === 'lg'
      ? { width: 140, height: 60 }
      : size === 'md'
        ? { width: 76, height: 32 }
        : size === 'xs'
          ? { width: 40, height: 17 }
          : { width: 56, height: 24 };

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));
  const rawTx = calmMode ? 0 : clamp(gazeX, -1, 1) * 6;
  const rawTy = calmMode ? 0 : clamp(gazeY, -1, 1) * 3;
  const tx = canSaccade && Math.abs(rawTx) < 0.2 ? saccade.x : rawTx;
  const ty = canSaccade && Math.abs(rawTy) < 0.2 ? saccade.y : rawTy;

  const gazeTransformStyle: React.CSSProperties = {
    transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`,
    transition: calmMode ? undefined : 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const renderSolidBlock = (
    x: number,
    y: number,
    w: number,
    h: number,
    rx: number,
    color: string,
    opts?: { glint?: boolean; doubleGlint?: boolean }
  ) => {
    if (blinkPhase === 2) {
      const cy = y + h / 2 - 1.5;
      return <rect x={x} y={cy} width={w} height={3} rx={1.5} fill={color} />;
    }
    const effH = blinkPhase === 1 ? Math.max(4, Math.round(h * 0.42)) : h;
    const effY = blinkPhase === 1 ? y + (h - effH) / 2 : y;
    const effRx = blinkPhase === 1 ? Math.min(rx, 2.5) : rx;

    return (
      <g>
        <rect x={x} y={effY} width={w} height={effH} rx={effRx} fill={color} />
        {opts?.glint && blinkPhase === 0 && effH >= 10 && (
          <circle cx={x + 5.5} cy={effY + 5} r={1.8} fill="#FFFFFF" opacity={0.92} />
        )}
        {opts?.doubleGlint && blinkPhase === 0 && effH >= 16 && (
          <circle cx={x + 9} cy={effY + 9} r={1.1} fill="#FFFFFF" opacity={0.85} />
        )}
      </g>
    );
  };

  const renderBody = () => {
    if (mood === 'paused') {
      return (
        <g style={{ filter: 'drop-shadow(0 0 2px rgba(245, 242, 235, 0.28))' }}>
          {/* Sunglasses frames */}
          <rect x={8} y={7} width={28} height={22} rx={5} fill="#1D1D1A" stroke="#F5F2EB" strokeWidth={2.5} />
          <rect x={48} y={7} width={28} height={22} rx={5} fill="#1D1D1A" stroke="#F5F2EB" strokeWidth={2.5} />
          {/* Bridge */}
          <rect x={36} y={13} width={12} height={3} rx={1} fill="#F5F2EB" />
          {/* Diagonal Acid Volt shine bars */}
          <polygon points="14,11 21,11 15,24 12,24" fill="var(--accent)" opacity={0.9} />
          <polygon points="54,11 61,11 55,24 52,24" fill="var(--accent)" opacity={0.9} />
        </g>
      );
    }

    if (mood === 'peek_alert') {
      const shift = peekDirection >= 0 ? 5 : -5;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(255, 77, 46, 0.45))' }}>
          <g transform={`translate(${shift}, 0)`}>
            {renderSolidBlock(14, 11, 22, 18, 4.5, '#FFB800', { glint: true })}
            {renderSolidBlock(48, 11, 22, 18, 4.5, '#FFB800', { glint: true })}
            {/* Inward-slanted angry brows */}
            <polygon points="12,5 38,13 38,17 12,9" fill="#FF4D2E" />
            <polygon points="72,5 46,13 46,17 72,9" fill="#FF4D2E" />
          </g>
        </g>
      );
    }

    if (isDragHover) {
      const bounce = animTick % 2 === 1 ? -2 : 0;
      return (
        <g
          style={{
            ...gazeTransformStyle,
            filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.5))',
          }}
        >
          <g transform={`translate(0, ${bounce})`}>
            {renderSolidBlock(13, 5, 23, 26, 6, 'var(--accent)', { glint: true, doubleGlint: true })}
            {renderSolidBlock(48, 5, 23, 26, 6, 'var(--accent)', { glint: true, doubleGlint: true })}
          </g>
        </g>
      );
    }

    // Distinct animated expressions for OS events (charger, battery, Bluetooth/TWS, Wi-Fi, volume)
    if (eventReaction === 'charging') {
      const bounce = animTick % 2 === 1 ? -2 : 0;
      const boltPulse = animTick % 2 === 0 ? 1 : 0.72;
      return (
        <g style={{ filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.5))' }}>
          <g transform={`translate(0, ${bounce})`}>
            <path
              d="M 11 23 Q 21 8 31 23"
              stroke="var(--accent)"
              strokeWidth={4.5}
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 53 23 Q 63 8 73 23"
              stroke="var(--accent)"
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
        </g>
      );
    }

    if (eventReaction === 'battery_unplug') {
      const droop = animTick % 2 === 1 ? 1.5 : 0;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(255, 184, 0, 0.4))' }}>
          <g transform={`translate(0, ${droop})`}>
            {renderSolidBlock(14, 11, 22, 16, 4.5, '#FFB800', { glint: true })}
            {renderSolidBlock(48, 11, 22, 16, 4.5, '#FFB800', { glint: true })}
            {/* Concerned / surprised outer-slanted brows */}
            <polygon points="12,11 36,5 36,9 12,15" fill="#0B0B0A" />
            <polygon points="72,11 48,5 48,9 72,15" fill="#0B0B0A" />
          </g>
        </g>
      );
    }

    if (eventReaction === 'battery_low') {
      const blinkWarn = animTick % 2 === 0 ? 1 : 0.35;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(255, 77, 46, 0.45))' }}>
          {/* Heavy sleepy squinted bars */}
          <rect x={13} y={17} width={22} height={7} rx={3} fill="#FF4D2E" />
          <rect x={49} y={17} width={22} height={7} rx={3} fill="#FF4D2E" />
          <polygon points="12,11 36,15 36,18 12,14" fill="#FFB800" />
          <polygon points="72,11 48,15 48,18 72,14" fill="#FFB800" />
          <circle cx={42} cy={8} r={2.8} fill="#FF4D2E" opacity={blinkWarn} />
        </g>
      );
    }

    if (eventReaction === 'bluetooth') {
      const wave1 = animTick % 2 === 0 ? 0.95 : 0.4;
      const wave2 = animTick % 2 === 1 ? 0.95 : 0.35;
      return (
        <g style={{ filter: 'drop-shadow(0 0 3px rgba(57, 255, 136, 0.45))' }}>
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
          {/* Animated TWS / Bluetooth sound wave arcs */}
          <path d="M 9 11 Q 4 18 9 25" stroke="#39FF88" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={wave1} />
          <path d="M 4 8 Q -2 18 4 28" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" fill="none" opacity={wave2} />
          <path d="M 75 11 Q 80 18 75 25" stroke="#39FF88" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={wave1} />
          <path d="M 80 8 Q 86 18 80 28" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" fill="none" opacity={wave2} />
        </g>
      );
    }

    if (eventReaction === 'wifi_on') {
      const pulseInner = animTick % 3 !== 0 ? 0.95 : 0.4;
      const pulseOuter = animTick % 3 === 2 ? 0.95 : 0.35;
      return (
        <g style={{ filter: 'drop-shadow(0 0 3px rgba(57, 255, 136, 0.45))' }}>
          {renderSolidBlock(14, 11, 21, 19, 5, '#39FF88', { glint: true, doubleGlint: true })}
          {renderSolidBlock(49, 11, 21, 19, 5, '#39FF88', { glint: true, doubleGlint: true })}
          {/* Top-center mini Wi-Fi signal arcs */}
          <path d="M 35 7 Q 42 2 49 7" stroke="var(--accent)" strokeWidth={2.3} strokeLinecap="round" fill="none" opacity={pulseInner} />
          <path d="M 31 3 Q 42 -4 53 3" stroke="#39FF88" strokeWidth={2} strokeLinecap="round" fill="none" opacity={pulseOuter} />
        </g>
      );
    }

    if (eventReaction === 'wifi_off') {
      const shake = animTick % 2 === 0 ? -1.5 : 1.5;
      return (
        <g style={{ filter: 'drop-shadow(0 0 3px rgba(255, 77, 46, 0.5))' }}>
          <g transform={`translate(${shake}, 0)`}>
            {/* Bold X X shocked eyes */}
            <line x1={15} y1={10} x2={33} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={33} y1={10} x2={15} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={51} y1={10} x2={69} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
            <line x1={69} y1={10} x2={51} y2={26} stroke="#FF4D2E" strokeWidth={4.5} strokeLinecap="round" />
          </g>
        </g>
      );
    }

    if (eventReaction === 'volume') {
      const barH = animTick % 2 === 0 ? 14 : 9;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(var(--accent-rgb), 0.45))' }}>
          {renderSolidBlock(14, 10, 21, 16, 4.5, 'var(--accent)', { glint: true })}
          {renderSolidBlock(49, 10, 21, 16, 4.5, 'var(--accent)', { glint: true })}
          <rect x={4} y={26 - barH} width={3.5} height={barH} rx={1.5} fill="var(--accent)" />
          <rect x={76.5} y={26 - barH} width={3.5} height={barH} rx={1.5} fill="var(--accent)" />
        </g>
      );
    }

    if (eventReaction === 'reminder') {
      const bounce = animTick % 2 === 1 ? -2.5 : 0;
      const leftSparkle = animTick % 2 === 0;
      return (
        <g style={{ filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.55))' }}>
          <g transform={`translate(0, ${bounce})`}>
            {renderSolidBlock(14, 7, 22, 21, 5.5, 'var(--accent)', { glint: true, doubleGlint: true })}
            {renderSolidBlock(48, 7, 22, 21, 5.5, 'var(--accent)', { glint: true, doubleGlint: true })}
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
        </g>
      );
    }

    const activeQuirk = pokeReaction ?? idleQuirk;

    if (activeQuirk === 'wink') {
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(var(--accent-rgb), 0.45))' }}>
          {renderSolidBlock(14, 8, 22, 20, 5, 'var(--accent)', { glint: true })}
          <path
            d="M 67 10 L 50 18 L 67 26"
            stroke="var(--accent)"
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );
    }

    if (activeQuirk === 'curious') {
      return (
        <g
          style={{
            transform: 'translate(3px, -1px)',
            filter: 'drop-shadow(0 0 2.5px rgba(245, 242, 235, 0.35))',
          }}
        >
          {renderSolidBlock(13, 6, 23, 23, 5.5, '#F5F2EB', { glint: true, doubleGlint: true })}
          {renderSolidBlock(49, 13, 21, 13, 4, '#F5F2EB', { glint: true })}
          <path
            d="M 12 3 Q 24 0 36 4"
            stroke="var(--accent)"
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }

    if (activeQuirk === 'sleepy') {
      const zFloat = animTick % 2 === 1 ? -2 : 0;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2px rgba(181, 176, 164, 0.3))' }}>
          <rect x={14} y={16} width={22} height={8} rx={3.5} fill="#B5B0A4" />
          <rect x={48} y={16} width={22} height={8} rx={3.5} fill="#B5B0A4" />
          <path
            d="M 70 6 H 79 L 70 14 H 79"
            transform={`translate(0, ${zFloat})`}
            stroke="var(--accent)"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );
    }

    if (mood === 'gesture' || activeQuirk === 'happy') {
      const bounce = animTick % 2 === 1 ? -2 : 0;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(var(--accent-rgb), 0.45))' }}>
          <g transform={`translate(0, ${bounce})`}>
            <path
              d="M 14 24 Q 25 8 36 24"
              stroke="var(--accent)"
              strokeWidth={4.5}
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 48 24 Q 59 8 70 24"
              stroke="var(--accent)"
              strokeWidth={4.5}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>
      );
    }

    if (mood === 'focus_break') {
      const sparkleLeft = animTick % 2 === 0;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(57, 255, 136, 0.4))' }}>
          <path
            d="M 14 24 Q 25 9 36 24"
            stroke="#39FF88"
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 48 24 Q 59 9 70 24"
            stroke="#39FF88"
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
          {/* Subtle alternating corner diamond sparkles */}
          <polygon
            points={sparkleLeft ? '7,5 9,9 7,13 5,9' : '77,5 79,9 77,13 75,9'}
            fill="#39FF88"
            opacity={0.9}
          />
        </g>
      );
    }

    if (isThinking) {
      const lookLeft = Math.floor(animTick / 2) % 2 === 0;
      const shiftX = lookLeft ? -5 : 5;
      const activeDot = animTick % 3;
      return (
        <g style={{ filter: 'drop-shadow(0 0 2px rgba(245, 242, 235, 0.35))' }}>
          <g
            style={{
              transform: `translate(${shiftX}px, -2px)`,
              transition: calmMode ? undefined : 'transform 200ms ease',
            }}
          >
            {renderSolidBlock(14, 7, 22, 19, 5, '#F5F2EB', { glint: true })}
            {renderSolidBlock(48, 7, 22, 19, 5, '#F5F2EB', { glint: true })}
          </g>
          {[35, 42, 49].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy={32}
              r={1.8}
              fill={i === activeDot ? 'var(--accent)' : '#4E4D45'}
            />
          ))}
        </g>
      );
    }

    if (handDetected) {
      return (
        <g
          style={{
            ...gazeTransformStyle,
            filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.5))',
          }}
        >
          {renderSolidBlock(13, 13, 24, 10, 3, 'var(--accent)', { glint: true })}
          {renderSolidBlock(47, 13, 24, 10, 3, 'var(--accent)', { glint: true })}
        </g>
      );
    }

    if (mood === 'away') {
      const zFloat = animTick % 2 === 1 ? -2 : 0;
      return (
        <g>
          <rect x={12} y={20} width={22} height={4} rx={2} fill="#7F7B71" />
          <rect x={42} y={20} width={22} height={4} rx={2} fill="#7F7B71" />
          <path
            d="M 69 7 H 78 L 69 16 H 78"
            transform={`translate(0, ${zFloat})`}
            stroke="#B5B0A4"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );
    }

    if (isHovered) {
      if (eyeStyle === 'pill') {
        return (
          <g style={gazeTransformStyle}>
            {renderSolidBlock(14, 3, 22, 29, 11, '#FFF4DF', { glint: true, doubleGlint: true })}
            {blinkPhase === 2 ? (
              <rect x={49} y={17} width={20} height={3} rx={1.5} fill="#FFF4DF" />
            ) : (
              <path
                d="M 49 20 Q 59 11 69 20"
                stroke="#FFF4DF"
                strokeWidth={4.5}
                strokeLinecap="round"
                fill="none"
              />
            )}
            <rect x={5} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.78} />
            <rect x={72} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.78} />
          </g>
        );
      }
      if (eyeStyle === 'visor') {
        return (
          <g style={{ ...gazeTransformStyle, filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.55))' }}>
            <rect x={5} y={7} width={74} height={22} rx={6} fill="#171715" stroke="var(--accent)" strokeWidth={2} />
            <rect x={41} y={11} width={2} height={14} fill="#2E2D28" />
            {blinkPhase === 2 ? (
              <rect x={12} y={17} width={60} height={2.2} rx={1} fill="var(--accent)" opacity={0.85} />
            ) : blinkPhase === 1 ? (
              <>
                <rect x={12} y={15.5} width={24} height={5} rx={1.5} fill="var(--accent)" />
                <rect x={48} y={15.5} width={24} height={5} rx={1.5} fill="var(--accent)" />
              </>
            ) : (
              <>
                <rect x={12} y={11} width={24} height={14} rx={2} fill="var(--accent)" />
                <rect x={48} y={15} width={24} height={6} rx={2} fill="var(--accent)" />
                <rect x={14} y={13} width={20} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
                <rect x={50} y={16.5} width={20} height={1.8} rx={0.9} fill="#FFFFFF" opacity={0.8} />
              </>
            )}
          </g>
        );
      }
      return (
        <g style={gazeTransformStyle}>
          {renderSolidBlock(14, 6, 22, 24, 5, '#F5F2EB', { glint: true })}
          {renderSolidBlock(48, 12, 22, 13, 4, '#F5F2EB', { glint: true })}
        </g>
      );
    }

    if (isPlayingMusic) {
      const bob = animTick % 2 === 1 ? -2 : 0;
      const eqLeftH = animTick % 2 === 0 ? 11 : 17;
      const eqRightH = animTick % 2 === 0 ? 17 : 10;
      if (eyeStyle === 'visor') {
        return (
          <g style={{ filter: 'drop-shadow(0 0 3px rgba(57, 255, 136, 0.45))' }}>
            <g style={gazeTransformStyle}>
              <g transform={`translate(0, ${bob})`}>
                <rect x={7} y={7} width={70} height={22} rx={6} fill="#171715" stroke="#39FF88" strokeWidth={1.8} />
                <rect x={41} y={11} width={2} height={14} fill="#263329" />
                {blinkPhase === 2 ? (
                  <rect x={13} y={17} width={58} height={2.2} rx={1} fill="#39FF88" opacity={0.85} />
                ) : blinkPhase === 1 ? (
                  <>
                    <rect x={13} y={15.5} width={22} height={5} rx={1.5} fill="#39FF88" />
                    <rect x={49} y={15.5} width={22} height={5} rx={1.5} fill="#39FF88" />
                  </>
                ) : (
                  <>
                    <rect x={13} y={13} width={22} height={10} rx={2} fill="#39FF88" />
                    <rect x={49} y={13} width={22} height={10} rx={2} fill="#39FF88" />
                    <rect x={15} y={15} width={18} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
                    <rect x={51} y={15} width={18} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
                  </>
                )}
              </g>
            </g>
            <rect x={2} y={28 - eqLeftH} width={3} height={eqLeftH} rx={1.5} fill="#39FF88" opacity={0.85} />
            <rect x={79} y={28 - eqRightH} width={3} height={eqRightH} rx={1.5} fill="#39FF88" opacity={0.85} />
          </g>
        );
      }
      return (
        <g style={{ filter: 'drop-shadow(0 0 2.5px rgba(57, 255, 136, 0.4))' }}>
          <g style={gazeTransformStyle}>
            <g transform={`translate(0, ${bob})`}>
              {blinkPhase === 2 ? (
                <>
                  <rect x={14} y={17} width={22} height={3} rx={1.5} fill="#39FF88" />
                  <rect x={48} y={17} width={22} height={3} rx={1.5} fill="#39FF88" />
                </>
              ) : blinkPhase === 1 ? (
                <>
                  <rect x={14} y={14} width={22} height={9} rx={3} fill="#39FF88" />
                  <rect x={48} y={14} width={22} height={9} rx={3} fill="#39FF88" />
                </>
              ) : (
                <>
                  <path
                    d="M 14 25 V 15 C 14 8, 36 8, 36 15 V 25 Q 25 18 14 25 Z"
                    fill="#39FF88"
                  />
                  <path
                    d="M 48 25 V 15 C 48 8, 70 8, 70 15 V 25 Q 59 18 48 25 Z"
                    fill="#39FF88"
                  />
                  <circle cx={19.5} cy={13.5} r={1.6} fill="#FFFFFF" opacity={0.9} />
                  <circle cx={53.5} cy={13.5} r={1.6} fill="#FFFFFF" opacity={0.9} />
                </>
              )}
              {eyeStyle === 'pill' && (
                <>
                  <rect x={6} y={25} width={6.5} height={3} rx={1.5} fill="#FF8FA3" opacity={0.72} />
                  <rect x={71.5} y={25} width={6.5} height={3} rx={1.5} fill="#FF8FA3" opacity={0.72} />
                </>
              )}
            </g>
          </g>
          {/* Slim side equalizer accents */}
          <rect x={3} y={28 - eqLeftH} width={3} height={eqLeftH} rx={1.5} fill="#39FF88" opacity={0.85} />
          <rect x={78} y={28 - eqRightH} width={3} height={eqRightH} rx={1.5} fill="#39FF88" opacity={0.85} />
        </g>
      );
    }

    // Default eyes adapted by selected EyeStyleId
    if (eyeStyle === 'pill') {
      return (
        <g style={gazeTransformStyle}>
          {renderSolidBlock(14, 4, 22, 28, 11, '#FFF4DF', { glint: true, doubleGlint: true })}
          {renderSolidBlock(48, 4, 22, 28, 11, '#FFF4DF', { glint: true, doubleGlint: true })}
          <rect x={5} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.72} />
          <rect x={72} y={25} width={7} height={3.5} rx={1.75} fill="#FF8FA3" opacity={0.72} />
        </g>
      );
    }
    if (eyeStyle === 'visor') {
      return (
        <g style={{ ...gazeTransformStyle, filter: 'drop-shadow(0 0 3px rgba(var(--accent-rgb), 0.55))' }}>
          <rect x={5} y={7} width={74} height={22} rx={6} fill="#171715" stroke="#66635A" strokeWidth={2} />
          <rect x={41} y={11} width={2} height={14} fill="#2E2D28" />
          {blinkPhase === 2 ? (
            <rect x={12} y={17} width={60} height={2.2} rx={1} fill="var(--accent)" opacity={0.8} />
          ) : blinkPhase === 1 ? (
            <>
              <rect x={12} y={15.5} width={24} height={5} rx={1.5} fill="var(--accent)" />
              <rect x={48} y={15.5} width={24} height={5} rx={1.5} fill="var(--accent)" />
            </>
          ) : (
            <>
              <rect x={12} y={13} width={24} height={10} rx={2} fill="var(--accent)" />
              <rect x={48} y={13} width={24} height={10} rx={2} fill="var(--accent)" />
              <rect x={14} y={15} width={20} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
              <rect x={50} y={15} width={20} height={2} rx={1} fill="#FFFFFF" opacity={0.85} />
            </>
          )}
        </g>
      );
    }
    return (
      <g style={gazeTransformStyle}>
        {renderSolidBlock(14, 8, 22, 20, 5, '#F5F2EB', { glint: true })}
        {renderSolidBlock(48, 8, 22, 20, 5, '#F5F2EB', { glint: true })}
      </g>
    );
  };

  return (
    <svg
      width={dimensions.width}
      height={dimensions.height}
      viewBox="0 0 84 36"
      fill="none"
      onClick={interactive ? (e) => triggerPoke(e) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerPoke(e);
              }
            }
          : undefined
      }
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? 'Mata Gestry interaktif, klik untuk mengedip' : undefined}
      aria-hidden={interactive ? undefined : true}
      className={`shrink-0 select-none overflow-visible ${
        interactive ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]' : ''
      }`}
    >
      {renderBody()}
    </svg>
  );
}
