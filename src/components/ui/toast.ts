// Minimal toast bus shared between islands.
//
// Rules from the UX guidance: confirmations auto-dismiss in 3–5s, but nothing
// that needs reading or acting on is ever put in a toast alone — cart errors and
// payment failures are rendered inline where the action happened.

import { useSyncExternalStore } from 'react';

export type Toast = {
  id: number;
  title: string;
  body?: string;
  tone?: 'default' | 'success' | 'danger';
  /** optional inline action, e.g. "view cart" */
  action?: { label: string; href: string };
  duration?: number;
};

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function schedule(id: number, duration: number) {
  if (typeof window === 'undefined') return;
  window.setTimeout(() => dismiss(id), duration);
}

export function toast(input: Omit<Toast, 'id' | 'duration'> & { duration?: number }) {
  const id = nextId++;
  const duration = input.duration ?? 4000;
  toasts = [...toasts, { ...input, id }];
  emit();
  schedule(id, duration);
  return id;
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const getSnapshot = () => toasts;
const EMPTY: Toast[] = [];

export function useToasts() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
