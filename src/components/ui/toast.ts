// Toast bus — framework-free.
//
// Toasts are the one piece of UI that must work from anywhere (a 3D island, a
// plain script, a future API callback). Keeping them out of React means the
// storefront pages never load React just to show a confirmation.
//
// Rules from the UX guidance: confirmations auto-dismiss in 4s, but anything the
// user must read or act on is rendered inline where it happened — never only in
// a toast (see the coupon errors in the cart, the field errors in checkout).

export type Toast = {
  title: string;
  body?: string;
  tone?: 'default' | 'success' | 'danger';
  action?: { label: string; href: string };
  duration?: number;
};

const HOST_ID = 'toast-host';

function host(): HTMLElement {
  let el = document.getElementById(HOST_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = HOST_ID;
    el.className = 'toast-host';
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  return el;
}

export function toast(input: Toast) {
  if (typeof document === 'undefined') return;
  const el = document.createElement('div');
  el.className = `toast toast-${input.tone ?? 'default'}`;
  el.setAttribute('role', input.tone === 'danger' ? 'alert' : 'status');

  const text = document.createElement('div');
  text.className = 'toast-text';
  const title = document.createElement('p');
  title.className = 'toast-title';
  title.textContent = input.title;
  text.appendChild(title);
  if (input.body) {
    const body = document.createElement('p');
    body.className = 'toast-body';
    body.textContent = input.body;
    text.appendChild(body);
  }
  if (input.action) {
    const a = document.createElement('a');
    a.className = 'toast-action';
    a.href = input.action.href;
    a.textContent = input.action.label;
    text.appendChild(a);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  // language-neutral close label; the visible glyph is the same in both locales
  close.setAttribute('aria-label', document.documentElement.lang === 'fa' ? 'بستن' : 'Dismiss');
  close.textContent = '✕';
  const remove = () => {
    el.classList.add('is-out');
    window.setTimeout(() => el.remove(), 220);
  };
  close.addEventListener('click', remove);

  el.append(text, close);
  host().appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  window.setTimeout(remove, input.duration ?? 4000);
}
