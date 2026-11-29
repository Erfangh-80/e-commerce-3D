// Cart domain tests. Run with: npm test
//
// The cart is plain data + pure functions, so the money rules that users lose
// trust over (shipping thresholds, coupon minimums, tax base) are testable
// without a browser.
import {
  addLine, setQty, removeLine, clearCart, totals, fmtUSD, fmtMoney,
  MAX_QTY, FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT, TAX_RATE,
} from '../src/lib/cart.ts';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`}`);
};

const line = (over = {}) => ({
  productId: 'runner-a1', slug: 'runner-a1',
  name: { fa: 'رانر', en: 'Runner' }, size: 42,
  colorwayId: 'crimson', colorwayName: { fa: 'قرمز', en: 'Crimson' },
  colors: {}, designCode: 'kc1.AAA', unitPrice: 12900, image: '/x.png', ...over,
});

let s = addLine({ lines: [], coupon: null }, line());
eq('add creates one line', s.lines.length, 1);
s = addLine(s, line());
eq('same product+size+design merges', s.lines.length, 1);
eq('merge increments qty', s.lines[0].qty, 2);
s = addLine(s, line({ size: 43 }));
eq('different size is a new line', s.lines.length, 2);
s = addLine(s, line({ designCode: 'kc1.BBB' }));
eq('different design is a new line', s.lines.length, 3);

let s2 = addLine(clearCart(), line(), 99);
eq('qty caps at MAX_QTY', s2.lines[0].qty, MAX_QTY);
s2 = setQty(s2, s2.lines[0].key, 0);
eq('qty 0 removes the line', s2.lines.length, 0);

s = addLine(clearCart(), line({ unitPrice: 5000 }), 1);
let t = totals(s);
eq('subtotal', t.subtotal, 5000);
eq('shipping charged under threshold', t.shipping, SHIPPING_FLAT);
eq('tax on subtotal', t.tax, Math.round(5000 * TAX_RATE));
eq('total = subtotal+ship+tax', t.total, 5000 + SHIPPING_FLAT + Math.round(5000 * TAX_RATE));
eq('free shipping gap', t.freeShippingGap, FREE_SHIPPING_THRESHOLD - 5000);

s = addLine(clearCart(), line({ unitPrice: 10000 }), 1);
t = totals(s);
eq('free shipping at $100', t.shipping, 0);
eq('no gap', t.freeShippingGap, 0);

s = { ...addLine(clearCart(), line({ unitPrice: 10000 }), 1), coupon: 'KICKS10' };
t = totals(s);
eq('KICKS10 takes 10%', t.discount, 1000);
eq('tax computed after discount', t.tax, Math.round(9000 * TAX_RATE));
eq('total after discount', t.total, 9000 + Math.round(9000 * TAX_RATE));

s = { ...addLine(clearCart(), line({ unitPrice: 5000 }), 1), coupon: 'WELCOME20' };
t = totals(s);
eq('WELCOME20 rejected under min', t.discount, 0);
eq('coupon error surfaced', !!t.couponError, true);

s = { ...addLine(clearCart(), line(), 1), coupon: 'NOPE' };
eq('invalid coupon error', !!totals(s).couponError, true);

s = { ...addLine(clearCart(), line({ unitPrice: 12000 }), 1), coupon: 'save15' };
eq('fixed coupon case-insensitive', totals(s).discount, 1500);

s = { ...addLine(clearCart(), line({ unitPrice: 5000 }), 1), coupon: 'FREESHIP' };
eq('FREESHIP zeroes shipping', totals(s).shipping, 0);

t = totals(clearCart());
eq('empty cart total is 0', t.total, 0);
eq('empty cart no shipping', t.shipping, 0);

eq('fmtUSD integer', fmtUSD(12900), '$129');
eq('fmtUSD cents', fmtUSD(12950), '$129.50');
eq('fmtMoney en', fmtMoney(12900, 'en'), '$129');
eq('fmtMoney fa digits', fmtMoney(12900, 'fa'), '$۱۲۹');

s = addLine(addLine(clearCart(), line()), line({ size: 44 }));
s = removeLine(s, s.lines[0].key);
eq('remove line', s.lines.length, 1);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
