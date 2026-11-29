// React binding for the cart.
//
// The state machine lives in ./cart-core (deliberately React-free) so that the
// header badge script can read the cart without pulling a UI framework onto
// pages that have none. This file only adapts it to a hook.

import { useCallback, useSyncExternalStore } from 'react';
import type { CartLine, CartState } from './cart';
import {
  addToCart, applyCouponCode, cartTotals, clearAll, getCartSnapshot,
  removeCartLine, setLineQty, subscribeCart, STORAGE_KEY,
} from './cart-core';

export { getCartSnapshot, subscribeCart, STORAGE_KEY };
export { addToCart, cartTotals } from './cart-core';

const EMPTY: CartState = { lines: [], coupon: null };

export function useCart() {
  const cart = useSyncExternalStore(subscribeCart, getCartSnapshot, () => EMPTY);
  const sum = cartTotals(cart);

  const add = useCallback((line: Omit<CartLine, 'key' | 'qty'>, qty = 1) => {
    addToCart(line, qty);
  }, []);

  const update = useCallback((key: string, qty: number) => {
    setLineQty(key, qty);
  }, []);

  const remove = useCallback((key: string) => {
    removeCartLine(key);
  }, []);

  const applyCoupon = useCallback((code: string | null) => {
    applyCouponCode(code);
  }, []);

  const clear = useCallback(() => clearAll(), []);

  return { cart, ...sum, add, update, remove, applyCoupon, clear };
}
