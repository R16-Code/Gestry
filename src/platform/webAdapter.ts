import type { CompanionState } from '../core/types';
import type { PlatformAdapter } from './adapter';

export class WebPlatformAdapter implements PlatformAdapter {
  readonly kind = 'web' as const;

  getNotificationPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  async requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    try {
      return await Notification.requestPermission();
    } catch {
      return 'denied';
    }
  }

  notify(title: string, body: string): void {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (document.visibilityState === 'visible') return;
    try {
      new Notification(title, { body, silent: false });
    } catch {
      // Ignore notification restriction
    }
  }

  updateStatusBadge(state: CompanionState, label: string): void {
    if (typeof document === 'undefined') return;
    if (state === 'idle') {
      document.title = 'Gestry - Touchless Command Center & Living Dynamic Island';
    } else {
      document.title = `${label} | Gestry`;
    }
  }
}

export const platformAdapter: PlatformAdapter = new WebPlatformAdapter();
