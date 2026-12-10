import { resolveActionMeta } from './actions';
import type {
  DailyActionId,
  FaceBox,
  GestureEvent,
  GestureHoldPreview,
  GestureType,
  Point2D,
  WorkspaceRoutine,
} from './types';

interface PalmTrackPoint {
  x: number;
  y: number;
  t: number;
}

export interface GestureResult {
  triggered: GestureEvent | null;
  holdPreview: GestureHoldPreview;
  pinchDragDeltaY: number | null;
}

const HOLD_MS = 620;
const COOLDOWN_MS = 950;
const SWIPE_WINDOW_MS = 550;
const SWIPE_MIN_DELTA = 0.16;
const HOLD_MAX_DRIFT = 0.038;
const MIN_PALM_SCALE = 0.075;

function dist2D(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function fingerStraightness(lm: Point2D[], mcpIdx: number, pipIdx: number, tipIdx: number): number {
  const mcp = lm[mcpIdx];
  const pip = lm[pipIdx];
  const tip = lm[tipIdx];
  if (!mcp || !pip || !tip) return 0;

  const v1x = pip.x - mcp.x;
  const v1y = pip.y - mcp.y;
  const v2x = tip.x - pip.x;
  const v2y = tip.y - pip.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);
  if (len1 < 0.004 || len2 < 0.004) return 0;

  return (v1x * v2x + v1y * v2y) / (len1 * len2);
}

function isFingerStraightUp(lm: Point2D[], tipIdx: number, pipIdx: number, mcpIdx: number): boolean {
  const wrist = lm[0];
  const tip = lm[tipIdx];
  const pip = lm[pipIdx];
  const mcp = lm[mcpIdx];
  if (!wrist || !tip || !pip || !mcp) return false;

  const tipDist = dist2D(tip, wrist);
  const pipDist = dist2D(pip, wrist);
  const mcpDist = dist2D(mcp, wrist);
  const straight = fingerStraightness(lm, mcpIdx, pipIdx, tipIdx);

  return (
    tip.y < pip.y - 0.01 &&
    pip.y < mcp.y &&
    tipDist > pipDist * 1.14 &&
    tipDist > mcpDist * 1.5 &&
    straight > 0.78
  );
}

function countRadialExtendedFingers(lm: Point2D[]): number {
  const wrist = lm[0];
  const pairs: [number, number][] = [
    [8, 6],
    [12, 10],
    [16, 14],
    [20, 18],
  ];
  let count = 0;
  for (const [tipIdx, pipIdx] of pairs) {
    if (dist2D(lm[tipIdx], wrist) > dist2D(lm[pipIdx], wrist) * 1.07) {
      count++;
    }
  }
  return count;
}

function isFingerCurled(lm: Point2D[], tipIdx: number, pipIdx: number, mcpIdx: number): boolean {
  const wrist = lm[0];
  const tip = lm[tipIdx];
  const pip = lm[pipIdx];
  const mcp = lm[mcpIdx];
  if (!wrist || !tip || !pip || !mcp) return false;

  const tipDist = dist2D(tip, wrist);
  const pipDist = dist2D(pip, wrist);
  const straight = fingerStraightness(lm, mcpIdx, pipIdx, tipIdx);
  return tipDist < pipDist * 1.06 || tip.y > pip.y || straight < 0.56;
}

function isInEatingOrFaceZone(palm: Point2D, primaryFace?: FaceBox | null): boolean {
  if (!primaryFace) return false;
  const fw = Math.max(primaryFace.width * 0.45, 0.06);
  const dx = Math.abs(palm.x - primaryFace.noseX);
  const dy = palm.y - primaryFace.noseY;
  return dx < fw * 1.3 && dy > -fw * 0.35 && dy < fw * 2.05;
}

function classifyStaticPose(lm: Point2D[]): GestureType | null {
  if (lm.length < 21) return null;

  const wrist = lm[0];
  const middleMcp = lm[9];
  const palmSize = dist2D(wrist, middleMcp);
  if (palmSize < MIN_PALM_SCALE) return null;

  const indexUp = isFingerStraightUp(lm, 8, 6, 5);
  const middleUp = isFingerStraightUp(lm, 12, 10, 9);
  const ringUp = isFingerStraightUp(lm, 16, 14, 13);
  const pinkyUp = isFingerStraightUp(lm, 20, 18, 17);

  const middleCurled = isFingerCurled(lm, 12, 10, 9);
  const ringCurled = isFingerCurled(lm, 16, 14, 13);
  const pinkyCurled = isFingerCurled(lm, 20, 18, 17);

  const thumbTip = lm[4];
  const indexMcp = lm[5];
  const pinkyMcp = lm[17];

  const palmUpright = wrist.y > middleMcp.y + palmSize * 0.45;
  if (!palmUpright) return null;

  const thumbSpread = dist2D(thumbTip, indexMcp) > palmSize * 0.65;
  const thumbTucked = dist2D(thumbTip, indexMcp) <= palmSize * 0.58 || dist2D(thumbTip, pinkyMcp) < palmSize * 0.88;
  const palmSpread = dist2D(indexMcp, pinkyMcp) > palmSize * 0.55;
  const fingersSpread = dist2D(lm[8], lm[20]) > palmSize * 0.85;

  // 5-finger open palm (all 4 fingers straight + thumb spread)
  if (indexUp && middleUp && ringUp && pinkyUp && palmSpread && fingersSpread && thumbSpread) {
    return 'open_palm';
  }

  // 4 fingers up with thumb tucked inside
  if (indexUp && middleUp && ringUp && pinkyUp && thumbTucked) {
    return 'four_fingers';
  }

  // 3 fingers up (index, middle, ring straight; pinky curled)
  if (indexUp && middleUp && ringUp && pinkyCurled) {
    return 'three_fingers';
  }

  // 2 fingers up (index + middle straight; ring & pinky curled)
  if (indexUp && middleUp && ringCurled && pinkyCurled) {
    return 'two_fingers';
  }

  // 1 finger up (index straight; middle, ring, pinky curled)
  if (indexUp && middleCurled && ringCurled && pinkyCurled) {
    return 'one_finger';
  }

  return null;
}

export const GESTURE_LABELS: Record<GestureType, string> = {
  open_palm: 'Telapak Terbuka',
  swipe_right: 'Geser Kanan',
  swipe_left: 'Geser Kiri',
  one_finger: '1 Jari',
  two_fingers: '2 Jari',
  three_fingers: '3 Jari',
  four_fingers: '4 Jari',
};

export class GestureRecognizer {
  private track: PalmTrackPoint[] = [];
  private activePose: GestureType | null = null;
  private poseStartedAt = 0;
  private poseAnchor: Point2D | null = null;
  private lastTriggeredAt = 0;
  private lastPinchY: number | null = null;

  reset(): void {
    this.track = [];
    this.activePose = null;
    this.poseStartedAt = 0;
    this.poseAnchor = null;
    this.lastPinchY = null;
  }

  update(
    handLandmarks: Point2D[] | null,
    now: number,
    bindings: Record<GestureType, DailyActionId>,
    options: {
      primaryFace?: FaceBox | null;
      airGestureEnabled: boolean;
      pinchVolumeEnabled: boolean;
      routines?: WorkspaceRoutine[];
    }
  ): GestureResult {
    if (!handLandmarks || handLandmarks.length < 21) {
      this.activePose = null;
      this.poseStartedAt = 0;
      this.poseAnchor = null;
      this.lastPinchY = null;
      this.track = this.track.filter((p) => now - p.t < SWIPE_WINDOW_MS);
      return {
        triggered: null,
        holdPreview: { type: null, progress: 0 },
        pinchDragDeltaY: null,
      };
    }

    const wrist = handLandmarks[0];
    const middleMcp = handLandmarks[9];
    const palmSize = dist2D(wrist, middleMcp);
    const palm = middleMcp ?? wrist;
    const inCooldown = now - this.lastTriggeredAt < COOLDOWN_MS;

    // 1. Pinch-and-Drag vertical slider for smooth volume control (locked when Air Gesture is OFF)
    // Accepts both natural pinch poses: other 3 fingers open (👌) OR curled (🤏),
    // while rejecting clenched fists (index folded completely into palm) and face/eating zones.
    const thumbTip = handLandmarks[4];
    const indexMcp = handLandmarks[5];
    const indexTip = handLandmarks[8];
    const indexExtendedFromPalm = dist2D(indexTip, wrist) > dist2D(indexMcp, wrist) * 1.15;
    const isPinching =
      options.airGestureEnabled &&
      options.pinchVolumeEnabled &&
      palmSize >= MIN_PALM_SCALE &&
      !isInEatingOrFaceZone(palm, options.primaryFace) &&
      indexExtendedFromPalm &&
      dist2D(thumbTip, indexTip) < palmSize * 0.36;

    if (isPinching) {
      const pinchY = (thumbTip.y + indexTip.y) / 2;
      let pinchDragDeltaY: number | null = null;
      if (this.lastPinchY !== null) {
        const dy = this.lastPinchY - pinchY;
        if (Math.abs(dy) > 0.005) {
          pinchDragDeltaY = dy;
        }
      }
      this.lastPinchY = pinchY;
      this.activePose = null;
      this.poseStartedAt = 0;
      this.poseAnchor = null;
      this.track = [];
      return {
        triggered: null,
        holdPreview: { type: null, progress: 0 },
        pinchDragDeltaY,
      };
    }
    this.lastPinchY = null;

    // 2. Horizontal Swipe detection
    const radialExtended = countRadialExtendedFingers(handLandmarks);
    this.track = this.track.filter((p) => now - p.t <= SWIPE_WINDOW_MS);

    if (radialExtended >= 2) {
      this.track.push({ x: palm.x, y: palm.y, t: now });

      if (!inCooldown && this.track.length >= 2) {
        const oldest = this.track[0];
        const deltaX = oldest.x - palm.x;
        const deltaY = Math.abs(oldest.y - palm.y);

        if (Math.abs(deltaX) >= SWIPE_MIN_DELTA && Math.abs(deltaX) > deltaY * 1.35) {
          const swipeType: GestureType = deltaX > 0 ? 'swipe_right' : 'swipe_left';
          const actionId = bindings[swipeType];
          this.lastTriggeredAt = now;
          this.track = [];
          this.activePose = null;
          this.poseAnchor = null;

          if (
            actionId &&
            actionId !== 'none' &&
            (options.airGestureEnabled || actionId === 'toggle_air_gesture')
          ) {
            return {
              triggered: {
                type: swipeType,
                gestureLabel: GESTURE_LABELS[swipeType],
                actionId,
                actionLabel: resolveActionMeta(actionId, options.routines).label,
                timestamp: now,
              },
              holdPreview: { type: null, progress: 0 },
              pinchDragDeltaY: null,
            };
          }
        }
      }
    }

    // 3. Ignore static poses inside eating/mouth zone
    if (isInEatingOrFaceZone(palm, options.primaryFace)) {
      this.activePose = null;
      this.poseStartedAt = 0;
      this.poseAnchor = null;
      return {
        triggered: null,
        holdPreview: { type: null, progress: 0 },
        pinchDragDeltaY: null,
      };
    }

    // 4. Static poses (Open Palm + 1-4 Fingers) — ignore poses mapped to 'none',
    // and when Air Gesture is OFF, ignore everything except toggle_air_gesture
    const pose = classifyStaticPose(handLandmarks);
    const mappedAction = pose ? bindings[pose] : 'none';
    const allowedWhileOff = options.airGestureEnabled || mappedAction === 'toggle_air_gesture';

    if (!pose || mappedAction === 'none' || !allowedWhileOff || inCooldown) {
      this.activePose = null;
      this.poseStartedAt = 0;
      this.poseAnchor = null;
      return {
        triggered: null,
        holdPreview: { type: null, progress: 0 },
        pinchDragDeltaY: null,
      };
    }

    if (pose !== this.activePose || !this.poseAnchor) {
      this.activePose = pose;
      this.poseStartedAt = now;
      this.poseAnchor = { x: palm.x, y: palm.y };
      return {
        triggered: null,
        holdPreview: { type: pose, progress: 0.08 },
        pinchDragDeltaY: null,
      };
    }

    if (dist2D(palm, this.poseAnchor) > HOLD_MAX_DRIFT) {
      this.poseStartedAt = now;
      this.poseAnchor = { x: palm.x, y: palm.y };
      return {
        triggered: null,
        holdPreview: { type: pose, progress: 0.08 },
        pinchDragDeltaY: null,
      };
    }

    const elapsed = now - this.poseStartedAt;
    const progress = Math.min(1, elapsed / HOLD_MS);

    if (elapsed >= HOLD_MS) {
      this.lastTriggeredAt = now;
      this.activePose = null;
      this.poseAnchor = null;
      this.track = [];
      return {
        triggered: {
          type: pose,
          gestureLabel: GESTURE_LABELS[pose],
          actionId: mappedAction,
          actionLabel: resolveActionMeta(mappedAction, options.routines).label,
          timestamp: now,
        },
        holdPreview: { type: null, progress: 0 },
        pinchDragDeltaY: null,
      };
    }

    return {
      triggered: null,
      holdPreview: { type: pose, progress },
      pinchDragDeltaY: null,
    };
  }
}
