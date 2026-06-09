import { makeAutoObservable } from 'mobx';
import type { Notification, Theme } from '@repo/shared-types';

let notificationId = 0;

export class UiStore {
  isLoading = false;
  theme: Theme = 'light';
  notifications: Notification[] = [];
  isMobileMenuOpen = false;

  constructor() {
    makeAutoObservable(this);
    this.loadTheme();
  }

  // ─── Loading ──────────────────────────────────────────────────────────────

  setLoading(value: boolean) {
    this.isLoading = value;
  }

  // ─── Theme ────────────────────────────────────────────────────────────────

  setTheme(theme: Theme) {
    this.theme = theme;
    localStorage.setItem('theme', theme);
    this.applyTheme(theme);
  }

  private loadTheme() {
    const saved = localStorage.getItem('theme') as Theme | null;
    if (saved) {
      this.theme = saved;
      this.applyTheme(saved);
    } else {
      // Respect system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.theme = prefersDark ? 'dark' : 'light';
      this.applyTheme(this.theme);
    }
  }

  private applyTheme(theme: Theme) {
    const html = document.documentElement;
    html.classList.remove('dark', 'theme-custom');
    if (theme === 'dark') html.classList.add('dark');
    if (theme === 'custom') html.classList.add('theme-custom');
  }

  toggleTheme() {
    const next: Theme = this.theme === 'light' ? 'dark' : this.theme === 'dark' ? 'custom' : 'light';
    this.setTheme(next);
  }

  // ─── Notifications ────────────────────────────────────────────────────────

  addNotification(notification: Omit<Notification, 'id'>) {
    const id = String(++notificationId);
    const duration = notification.duration ?? 4000;
    this.notifications.push({ ...notification, id });

    if (duration > 0) {
      setTimeout(() => this.removeNotification(id), duration);
    }
  }

  removeNotification(id: string) {
    this.notifications = this.notifications.filter((n) => n.id !== id);
  }

  notify(message: string, type: Notification['type'] = 'info') {
    this.addNotification({ message, type });
  }

  // ─── Mobile menu ──────────────────────────────────────────────────────────

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu() {
    this.isMobileMenuOpen = false;
  }
}
