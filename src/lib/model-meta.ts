import meta from '../../public/models/hero/meta.json';

export type PartCode = 'mesh' | 'sole' | 'capToe' | 'stripes' | 'band' | 'laces' | 'eyelets' | 'patch' | 'lining';
export type PartColors = Partial<Record<PartCode, string>>;
export type Preset = { name: { fa: string; en: string }; colors: PartColors };
export type ModelMeta = {
  id: string;
  name: { fa: string; en: string };
  modelUrl: string;
  parts: PartCode[];
  partLabels: Record<PartCode, [string, string]>;
  material: Record<PartCode, { metallic: number; roughness: number }>;
  presets: Preset[];
  stats: { bytes: number; triangles: number; meshTriangles: Record<string, number> };
};

export const model = meta as unknown as ModelMeta;
export const PART_ORDER: PartCode[] = ['mesh', 'sole', 'capToe', 'stripes', 'band', 'laces', 'patch', 'lining'];

/** Hex palette shown in the customizer: neutrals, warm, cool, plus a "custom" input. */
export const PALETTE = [
  '#FFFFFF', '#F5F2EC', '#DCD5C8', '#B5AD9E', '#8A8377', '#57534B', '#2B2926', '#131313',
  '#D9544A', '#B4121B', '#D97A3A', '#E8B44C', '#C9A24A', '#8C6A32', '#B26A4C', '#6E3B2E',
  '#1F2A44', '#3C5A8F', '#5E9BC4', '#7FC0BE', '#4E7A54', '#6B7A3C', '#9A86B8', '#C77E9E',
];

export function isValidHex(v: unknown): v is string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
}

/** Canonical design code: stable ordering so equal designs yield equal codes. */
export function encodeDesign(partColors: PartColors, parts: PartCode[]): string {
  const body = parts
    .filter((p) => isValidHex(partColors[p]))
    .map((p) => `${p}:${partColors[p]!.slice(1).toUpperCase()}`)
    .join('-');
  return `kc1.${btoa(body).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}`;
}

export function decodeDesign(code: string, parts: PartCode[]): PartColors | null {
  if (!code?.startsWith('kc1.')) return null;
  try {
    const b64 = code.slice(4).replace(/-/g, '+').replace(/_/g, '/');
    const body = atob(b64);
    const out: PartColors = {};
    for (const chunk of body.split('-')) {
      const [k, v] = chunk.split(':');
      if (parts.includes(k as PartCode) && /^[0-9A-F]{6}$/.test(v ?? '')) {
        out[k as PartCode] = `#${v}`;
      }
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

/** Relative share of each colour, used by the swatch ring next to the variants. */
export function colorShares(partColors: PartColors, parts: PartCode[]) {
  const counts = new Map<string, number>();
  for (const p of parts) {
    const hex = partColors[p];
    if (!hex) continue;
    counts.set(hex.toUpperCase(), (counts.get(hex.toUpperCase()) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  return [...counts.entries()].map(([hex, n]) => ({ hex, pct: (n / total) * 100 }));
}

export function conicRing(partColors: PartColors, parts: PartCode[]): string {
  const shares = colorShares(partColors, parts);
  if (!shares.length) return 'conic-gradient(#ddd 0% 100%)';
  let acc = 0;
  const stops = shares.map((s) => {
    const from = acc;
    acc += s.pct;
    return `${s.hex} ${from.toFixed(2)}% ${acc.toFixed(2)}%`;
  });
  return `conic-gradient(${stops.join(',')})`;
}
