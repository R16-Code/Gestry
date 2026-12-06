import type {
  BuiltinDailyActionId,
  DailyActionId,
  GestureType,
  RoutineActionId,
  WorkspaceRoutine,
} from './types';

export interface DailyActionMeta {
  id: DailyActionId;
  label: string;
  desktopHint: string;
}

export const DAILY_ACTIONS: Record<BuiltinDailyActionId, DailyActionMeta> = {
  none: {
    id: 'none',
    label: 'Tidak ada aksi',
    desktopHint: '-',
  },
  toggle_media: {
    id: 'toggle_media',
    label: 'Play / Pause Media',
    desktopHint: 'SMTC Play/Pause',
  },
  next_track: {
    id: 'next_track',
    label: 'Lagu / Video Berikutnya',
    desktopHint: 'SMTC Next',
  },
  prev_track: {
    id: 'prev_track',
    label: 'Lagu / Video Sebelumnya',
    desktopHint: 'SMTC Previous',
  },
  scroll_down: {
    id: 'scroll_down',
    label: 'Gulir Halaman ke Bawah',
    desktopHint: 'PageDown',
  },
  scroll_up: {
    id: 'scroll_up',
    label: 'Gulir Halaman ke Atas',
    desktopHint: 'PageUp',
  },
  turn_off_camera: {
    id: 'turn_off_camera',
    label: 'Matikan Kamera',
    desktopHint: 'Stop Camera',
  },
  toggle_air_gesture: {
    id: 'toggle_air_gesture',
    label: 'Nyalakan / Matikan Gestur',
    desktopHint: 'Gesture On/Off',
  },
  toggle_peek_guard: {
    id: 'toggle_peek_guard',
    label: 'Aktif / Matikan Peek Guard',
    desktopHint: 'Anti-Intip',
  },
  run_primary_routine: {
    id: 'run_primary_routine',
    label: 'Jalankan Mode Utama',
    desktopHint: 'Mode Aktivitas',
  },
  toggle_focus: {
    id: 'toggle_focus',
    label: 'Mulai / Jeda Timer Fokus',
    desktopHint: 'Focus Timer',
  },
};

export const SYSTEM_ACTION_OPTIONS: DailyActionMeta[] = Object.values(DAILY_ACTIONS).filter(
  (opt) => opt.id !== 'run_primary_routine'
);

export function isRoutineActionId(id: string): id is RoutineActionId {
  return id.startsWith('routine:');
}

export function makeRoutineActionId(routineId: string): RoutineActionId {
  return `routine:${routineId}`;
}

export function getRoutineIdFromAction(id: DailyActionId): string | null {
  return isRoutineActionId(id) ? id.slice('routine:'.length) : null;
}

export function resolveActionMeta(
  actionId: DailyActionId,
  routines: WorkspaceRoutine[] = []
): DailyActionMeta {
  if (isRoutineActionId(actionId)) {
    const routineId = actionId.slice('routine:'.length);
    const matched = routines.find((r) => r.id === routineId);
    if (matched) {
      return {
        id: actionId,
        label: `Jalankan: ${matched.name.trim() || 'Mode Aktivitas'}`,
        desktopHint: matched.apps.length > 0 ? `${matched.apps.length} app` : 'Mode Aktivitas',
      };
    }
    return {
      id: actionId,
      label: 'Mode tidak ditemukan',
      desktopHint: '-',
    };
  }

  if (actionId === 'run_primary_routine') {
    const first = routines[0];
    if (first) {
      return {
        id: 'run_primary_routine',
        label: `Jalankan: ${first.name.trim() || 'Mode Utama'}`,
        desktopHint: 'Mode Utama',
      };
    }
  }

  return DAILY_ACTIONS[actionId as BuiltinDailyActionId] ?? DAILY_ACTIONS.none;
}

export const DAILY_GESTURES: {
  type: GestureType;
  label: string;
  cue: string;
}[] = [
  { type: 'open_palm', label: 'Telapak Terbuka', cue: 'Tahan 5 jari terbuka & ibu jari melebar 0,6d' },
  { type: 'swipe_right', label: 'Geser Kanan', cue: 'Gerakkan telapak terbuka ke kanan' },
  { type: 'swipe_left', label: 'Geser Kiri', cue: 'Gerakkan telapak terbuka ke kiri' },
  { type: 'one_finger', label: '1 Jari (Telunjuk)', cue: 'Acungkan 1 jari telunjuk diam 0,6d' },
  { type: 'two_fingers', label: '2 Jari', cue: 'Acungkan telunjuk + jari tengah diam 0,6d' },
  { type: 'three_fingers', label: '3 Jari', cue: 'Acungkan 3 jari (telunjuk-manis) diam 0,6d' },
  { type: 'four_fingers', label: '4 Jari (Jempol Lipat)', cue: 'Acungkan 4 jari lurus dengan jempol dilipat 0,6d' },
];

export const DEFAULT_GESTURE_BINDINGS: Record<GestureType, DailyActionId> = {
  open_palm: 'toggle_media',
  swipe_right: 'next_track',
  swipe_left: 'prev_track',
  one_finger: 'none',
  two_fingers: 'none',
  three_fingers: 'none',
  four_fingers: 'none',
};
