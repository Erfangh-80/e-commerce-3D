import { useEffect } from 'react';
import { useCart } from '../../lib/cart-store';

/**
 * Keeps the server-rendered header badge in sync without making the whole header
 * a React island. Writes straight to the DOM node Astro rendered.
 */
export default function CartBadge({ lang = 'fa' }: { lang?: 'fa' | 'en' }) {
  const { count } = useCart();

  useEffect(() => {
    const node = document.querySelector('[data-cart-count]');
    const label = document.querySelector('[data-cart-count-label]');
    if (node) node.textContent = lang === 'fa' ? toFa(count) : String(count);
    if (label) {
      label.textContent = lang === 'fa'
        ? `${toFa(count)} کالا در سبد خرید`
        : `${count} item${count === 1 ? '' : 's'} in cart`;
    }
  }, [count, lang]);

  return null;
}

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const toFa = (n: number) => String(n).replace(/\d/g, (d) => FA[Number(d)]);
