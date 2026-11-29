// Client-side cart store.
//
// Plain module + useSyncExternalStore instead of a context provider: the header
// badge, the cart drawer, the PDP button and the checkout page all live in
// different Astro islands, so they cannot share React context. A module-level
// store with a localStorage back end lets every island observe the same state,
// and `storage` events keep two open tabs in sync.

import { useCallback, useSyncExternalStore } from 'react';
import {
  addLine, clearCart, removeLine, setQty, totals,
  type CartLine, type CartState,
} from './cart';

const STORAGE_KEY = 'kicks:cart:v1';
const EMPTY: CartState = { lines: [], coupon: null };

let state: CartState = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function read(): CartState {
  if (typeof localStorage === 'undefined') return EMPTY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as CartState;
    if (!Array.isArray(parsed?.lines)) return EMPTY;
    // drop anything that no longer has the fields the UI relies on
    const lines = parsed.lines.filter(
      (l): l is CartLine =>
        !!l && typeof l.key === 'string' && typeof l.unitPrice === 'number' && !!l.size,
    );
    return { lines, coupon: parsed.coupon ?? null };
  } catch {
    return EMPTY;
  }
}

function persist(next: CartState) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked — the in-memory cart still works */
  }
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  if (!hydrated && typeof window !== 'undefined') {
    hydrated = true;
    state = read();
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        state = read();
        listeners.forEach((l) => l());
      }
    });
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const getSnapshot = () => state;

export function useCart() {
  const cart = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const sum = totals(cart);

  const add = useCallback((line: Omit<CartLine, 'key' | 'qty'>, qty = 1) => {
    persist(addLine(state, line, qty));
  }, []);

  const update = useCallback((key: string, qty: number) => {
    persist(setQty(state, key, qty));
  }, []);

  const remove = useCallback((key: string) => {
    persist(removeLine(state, key));
  }, []);

  const applyCoupon = useCallback((code: string | null) => {
    persist({ ...state, coupon: code });
  }, []);

  const clear = useCallback(() => persist(clearCart()), []);

  return { cart, ...sum, add, update, remove, applyCoupon, clear };
}

/** Non-reactive reader for code that just needs the current total (e.g. badges). */
export function getCartSnapshot() {
  return state;
}

/** Plain subscription for non-React consumers (the header badge script). */
export function subscribeCart(fn: () => void) {
  // initialise the store the same way the hook does
  if (!hydrated && typeof window !== 'undefined') {
    hydrated = true;
    state = read();
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        state = read();
        listeners.forEach((l) => l());
      }
    });
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}
