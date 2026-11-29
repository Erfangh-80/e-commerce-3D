// Cart domain logic — framework-free so it can be unit tested in Node and reused
// by the Express API later.
//
// Money is integer cents everywhere. Floating point dollars drift once you start
// multiplying quantities and percentages, and a cart that disagrees with itself
// by a cent is a bug report.

import type { PartColors } from './model-meta';

export const CURRENCY = 'USD' as const;

export type CartLine = {
  /** stable identity: same product + size + design merges into one line */
  key: string;
  productId: string;
  slug: string;
  name: { fa: string; en: string };
  size: number;
  colorwayId: string;
  colorwayName: { fa: string; en: string };
  /** full colour map so we can redraw a thumbnail of the buyer's design */
  colors: PartColors;
  designCode: string;
  /** unit price in cents, captured at add-to-cart time */
  unitPrice: number;
  qty: number;
  image: string;
};

export type CartState = {
  lines: CartLine[];
  coupon: string | null;
};

export type Coupon = {
  code: string;
  kind: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSubtotal?: number;
  label: { fa: string; en: string };
};

/**
 * Demo coupons. The real validation moves to the Express API, but the shape is
 * final, so the UI never needs to change.
 */
export const COUPONS: Coupon[] = [
  { code: 'KICKS10', kind: 'percent', value: 10, label: { fa: '۱۰٪ تخفیف', en: '10% off' } },
  { code: 'WELCOME20', kind: 'percent', value: 20, minSubtotal: 15000, label: { fa: '۲۰٪ تخفیف بالای ۱۵۰ دلار', en: '20% off over $150' } },
  { code: 'FREESHIP', kind: 'shipping', value: 0, label: { fa: 'ارسال رایگان', en: 'Free shipping' } },
  { code: 'SAVE15', kind: 'fixed', value: 1500, minSubtotal: 10000, label: { fa: '۱۵ دلار تخفیف', en: '$15 off' } },
];

export const FREE_SHIPPING_THRESHOLD = 10000; // $100

/** Catalog prices are whole dollars; the cart works in cents. */
export const toCents = (dollars: number) => Math.round(dollars * 100);
export const SHIPPING_FLAT = 900; // $9
export const TAX_RATE = 0.09;
export const MAX_QTY = 8;

/** Same product + size + design collapses into a single line. */
export function lineKey(productId: string, size: number, designCode: string) {
  return `${productId}|${size}|${designCode}`;
}

export function addLine(state: CartState, line: Omit<CartLine, 'key' | 'qty'>, qty = 1): CartState {
  const key = lineKey(line.productId, line.size, line.designCode);
  const existing = state.lines.find((l) => l.key === key);
  if (existing) {
    return {
      ...state,
      lines: state.lines.map((l) =>
        l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l,
      ),
    };
  }
  return { ...state, lines: [...state.lines, { ...line, key, qty: Math.min(MAX_QTY, qty) }] };
}

export function setQty(state: CartState, key: string, qty: number): CartState {
  if (qty <= 0) return removeLine(state, key);
  return {
    ...state,
    lines: state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)),
  };
}

export function removeLine(state: CartState, key: string): CartState {
  return { ...state, lines: state.lines.filter((l) => l.key !== key) };
}

export function clearCart(): CartState {
  return { lines: [], coupon: null };
}

export function findCoupon(code: string | null | undefined): Coupon | null {
  if (!code) return null;
  return COUPONS.find((c) => c.code.toUpperCase() === code.trim().toUpperCase()) ?? null;
}

export type Totals = {
  count: number;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  /** cents still needed to unlock free shipping, or 0 when already unlocked */
  freeShippingGap: number;
  couponError: { fa: string; en: string } | null;
  coupon: Coupon | null;
};

export function totals(state: CartState): Totals {
  const count = state.lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = state.lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);

  const coupon = findCoupon(state.coupon);
  let couponError: Totals['couponError'] = null;

  if (state.coupon && !coupon) {
    couponError = { fa: 'این کد تخفیف معتبر نیست.', en: 'That coupon code is not valid.' };
  } else if (coupon?.minSubtotal && subtotal < coupon.minSubtotal) {
    couponError = {
      fa: `این کد برای سفارش‌های بالای ${fmtUSD(coupon.minSubtotal)} است.`,
      en: `This code needs a subtotal of ${fmtUSD(coupon.minSubtotal)} or more.`,
    };
  }

  const usable = coupon && !couponError ? coupon : null;

  let discount = 0;
  let shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;

  if (usable?.kind === 'percent') discount = Math.round((subtotal * usable.value) / 100);
  if (usable?.kind === 'fixed') discount = Math.min(subtotal, usable.value);
  if (usable?.kind === 'shipping') shipping = 0;

  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * TAX_RATE);
  const total = taxable + shipping + tax;

  return {
    count,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    freeShippingGap: subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FREE_SHIPPING_THRESHOLD - subtotal,
    couponError,
    coupon: usable,
  };
}

/* ------------------------------------------------------------------ format */

export function fmtUSD(cents: number): string {
  const n = cents / 100;
  return `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Server-side price formatting so the first render matches the hydrated one. */
export function money(cents: number, lang: 'fa' | 'en'): string {
  return fmtMoney(cents, lang);
}

/** Persian-facing prices use Persian digits with Latin thousands grouping. */
export function fmtMoney(cents: number, lang: 'fa' | 'en' = 'fa'): string {
  const base = fmtUSD(cents);
  if (lang === 'en') return base;
  return base.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}
