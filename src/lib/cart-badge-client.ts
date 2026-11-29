// Mounts the header cart badge. Imported by the layout so it runs on every page
// as a small module — no island, no React, no three.js.
import { mountCartBadges } from '../components/ui/CartBadge';

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCartBadges, { once: true });
  } else {
    mountCartBadges();
  }
}
