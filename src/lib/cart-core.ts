// The cart, with no framework attached.
//
// This half is imported by the header badge — a plain script that must never
// drag React into a marketing page. It used to live in cart-store.ts next to the
// `useSyncExternalStore` hook, and because bundlers follow the whole module the
// home page was quietly downloading the React runtime (982 KB of shared chunk)
// just to render a number. Keeping the state machine in its own React-free file
// means the badge costs ~1 KB and nothing else.
//
// cart-store.ts re-exports everything here for React consumers, so imports stay
// where they were.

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

function hydrate() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  state = read();
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = read();
      listeners.forEach((l) => l());
    }
  });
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

export function subscribeCart(fn: () => void) {
  hydrate();
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getCartSnapshot() {
  hydrate();
  return state;
}

/** Compute totals — re-exported so callers need only one import. */
export function cartTotals(cart: CartState = getCartSnapshot()) {
  return totals(cart);
}

export function addToCart(line: Omit<CartLine, 'key' | 'qty'>, qty = 1) {
  hydrate();
  persist(addLine(state, line, qty));
}

export function setLineQty(key: string, qty: number) {
  hydrate();
  persist(setQty(state, key, qty));
}

export function removeCartLine(key: string) {
  hydrate();
  persist(removeLine(state, key));
}

export function applyCouponCode(code: string | null) {
  hydrate();
  persist({ ...state, coupon: code });
}

export function clearAll() {
  hydrate();
  persist(clearCart());
}

export { STORAGE_KEY };
