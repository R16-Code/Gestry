import type { CompanionState } from '../core/types';

export interface PlatformAdapter {
  readonly kind: 'web' | 'tauri';
  notify(title: string, body: string): void;
  updateStatusBadge(state: CompanionState, label: string): void;
  requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'>;
  getNotificationPermission(): NotificationPermission | 'unsupported';
}
