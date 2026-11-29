// Cart badge updater — deliberately framework-free.
//
// This renders nothing React-specific: it reads the cart and writes two DOM text
// nodes that Astro already rendered. Shipping it as a plain script (not an
// island) means pages without 3D never download React or three.js at all.
// Import the React-free core directly: this module ships to every marketing
// page, and a single import of the hook file would drag React along with it.
import { getCartSnapshot, subscribeCart } from '../../lib/cart-core';

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const toFa = (n: number) => String(n).replace(/\d/g, (d) => FA[Number(d)]);

function paint(lang: 'fa' | 'en') {
  const { lines } = getCartSnapshot();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const node = document.querySelector('[data-cart-count]');
  const label = document.querySelector('[data-cart-count-label]');
  if (node) node.textContent = lang === 'fa' ? toFa(count) : String(count);
  if (label) {
    label.textContent = lang === 'fa'
      ? `${toFa(count)} کالا در سبد خرید`
      : `${count} item${count === 1 ? '' : 's'} in cart`;
  }
  document.querySelector('[data-cart-link]')?.classList.toggle('has-items', count > 0);
}

export function mountCartBadges() {
  document.querySelectorAll<HTMLElement>('[data-cart-badge]').forEach((el) => {
    const lang = (el.dataset.cartBadge as 'fa' | 'en') ?? 'fa';
    paint(lang);
    subscribeCart(() => paint(lang));
  });
}
