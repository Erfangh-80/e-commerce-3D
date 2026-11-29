// Catalog seed — the single source of truth for the storefront until the Express
// API takes over. Shapes intentionally mirror the planned API DTOs so swapping
// the data source later is a change of importer, not of components.

import type { PartColors } from '../lib/model-meta';

export type Money = { amount: number; currency: 'USD' | 'IRT' };
export type Colorway = { id: string; name: { fa: string; en: string }; colors: PartColors };
export type Product = {
  id: string;
  slug: string;
  name: { fa: string; en: string };
  tagline: { fa: string; en: string };
  price: number;
  compareAt?: number;
  category: CategoryId;
  ribbon?: 'new' | 'bestseller';
  colorways: Colorway[];
  sizes: number[];
  silhouette: 'runner' | 'court' | 'high' | 'kids';
  images: string[];
  rating: number;
  reviews: number;
  has3d: boolean;
};

export type CategoryId = 'running' | 'court' | 'high' | 'kids';

export const categories: { id: CategoryId; name: { fa: string; en: string } }[] = [
  { id: 'running', name: { fa: 'رانینگ', en: 'Running' } },
  { id: 'court', name: { fa: 'کورت', en: 'Court' } },
  { id: 'high', name: { fa: 'ساق‌بلند', en: 'High-tops' } },
  { id: 'kids', name: { fa: 'کودک', en: 'Kids' } },
];

/** Palettes reused across products; a colorway is a full part→colour map. */
const C = {
  crimson: {
    id: 'crimson', name: { fa: 'قرمز کلاسیک', en: 'Classic Crimson' },
    colors: { mesh: '#D9544A', sole: '#F7F5F0', capToe: '#E8E2D8', stripes: '#1F2A44', band: '#C9A24A', laces: '#F2F0EC', eyelets: '#C9CCD2', patch: '#2B2B2F', lining: '#5A5560' },
  },
  bone: {
    id: 'bone', name: { fa: 'استخوانی', en: 'Bone' },
    colors: { mesh: '#ECE5DA', sole: '#FAF8F4', capToe: '#DCD4C6', stripes: '#B6AB99', band: '#8F8474', laces: '#FFFFFF', eyelets: '#CFC6B5', patch: '#8A8272', lining: '#D6CEC1' },
  },
  midnight: {
    id: 'midnight', name: { fa: 'نیمه‌شب', en: 'Midnight' },
    colors: { mesh: '#22252F', sole: '#F2F2F4', capToe: '#2C3040', stripes: '#F2F2F4', band: '#22252F', laces: '#3A3F4D', eyelets: '#8F95A6', patch: '#F2F2F4', lining: '#12141B' },
  },
  olive: {
    id: 'olive', name: { fa: 'زیتونی', en: 'Olive' },
    colors: { mesh: '#5F6A3C', sole: '#2F3327', capToe: '#727D4B', stripes: '#C8C3A8', band: '#454A2B', laces: '#C8C3A8', eyelets: '#8F9280', patch: '#2F3327', lining: '#3B4028' },
  },
  glacier: {
    id: 'glacier', name: { fa: 'یخی', en: 'Glacier' },
    colors: { mesh: '#DCE7EE', sole: '#FFFFFF', capToe: '#C7D6E0', stripes: '#7FA8C4', band: '#9FB6C6', laces: '#FFFFFF', eyelets: '#AEBFCC', patch: '#5E86A3', lining: '#B9C9D6' },
  },
  cobalt: {
    id: 'cobalt', name: { fa: 'کبالت', en: 'Cobalt' },
    colors: { mesh: '#1F48B8', sole: '#F2F4F8', capToe: '#2F5FD0', stripes: '#F2F4F8', band: '#14337F', laces: '#F2F4F8', eyelets: '#9DB4E8', patch: '#F2C230', lining: '#122A66' },
  },
  sand: {
    id: 'sand', name: { fa: 'شنی', en: 'Sand' },
    colors: { mesh: '#D9C7A7', sole: '#FAF6EE', capToe: '#C4AF8C', stripes: '#8E7A5B', band: '#B9A382', laces: '#FAF6EE', eyelets: '#C9B79A', patch: '#6E5B40', lining: '#C7B395' },
  },
  onyx: {
    id: 'onyx', name: { fa: 'اونیکس', en: 'Onyx' },
    colors: { mesh: '#17171A', sole: '#2A2A2E', capToe: '#1F1F23', stripes: '#6E6E73', band: '#17171A', laces: '#2A2A2E', eyelets: '#6E6E73', patch: '#C2A057', lining: '#0E0E11' },
  },
  wheat: {
    id: 'wheat', name: { fa: 'گندمی', en: 'Wheat' },
    colors: { mesh: '#C8A469', sole: '#D9BE8A', capToe: '#B38E52', stripes: '#6E5330', band: '#A88042', laces: '#E8D2A8', eyelets: '#D6BC8C', patch: '#6E5330', lining: '#B3925C' },
  },
  bubblegum: {
    id: 'bubblegum', name: { fa: 'آدامسی', en: 'Bubblegum' },
    colors: { mesh: '#E88BB0', sole: '#FFFFFF', capToe: '#F2AEC8', stripes: '#C96A92', band: '#C96A92', laces: '#FFFFFF', eyelets: '#F0C4D6', patch: '#C96A92', lining: '#D887A7' },
  },
  aqua: {
    id: 'aqua', name: { fa: 'آبی‌آبی', en: 'Aqua' },
    colors: { mesh: '#5BC8D8', sole: '#FFFFFF', capToe: '#8FDCE6', stripes: '#2E9FAF', band: '#2E9FAF', laces: '#FFFFFF', eyelets: '#B5E2E9', patch: '#2E9FAF', lining: '#4FB0BF' },
  },
  sunbeam: {
    id: 'sunbeam', name: { fa: 'آفتابی', en: 'Sunbeam' },
    colors: { mesh: '#F2C230', sole: '#FFFFFF', capToe: '#F7D66A', stripes: '#D1A015', band: '#D1A015', laces: '#FFFFFF', eyelets: '#F5DE96', patch: '#D1A015', lining: '#E0B02A' },
  },
} satisfies Record<string, Colorway>;

const adultSizes = [40, 41, 42, 43, 44, 45];
const kidSizes = [28, 29, 30, 31, 32, 33];

function images(id: string, colorway: string, count = 3) {
  return Array.from({ length: count }, (_, i) => `/models/${id}/${colorway}-${i + 1}.png`);
}

export const products: Product[] = [
  {
    id: 'runner-a1', slug: 'runner-a1', name: { fa: 'رانر ای‌وان', en: 'Runner A1' },
    tagline: { fa: 'سبک، نفس‌گیر، برای دویدن روزانه', en: 'Light, breathable, built for daily miles' },
    price: 129, compareAt: 159, category: 'running', ribbon: 'bestseller',
    colorways: [C.crimson, C.bone, C.midnight], sizes: adultSizes, silhouette: 'runner',
    images: images('hero', 'crimson'), rating: 4.8, reviews: 214, has3d: true,
  },
  {
    id: 'runner-a2', slug: 'runner-a2', name: { fa: 'رانر ای‌تو', en: 'Runner A2' },
    tagline: { fa: 'فوم نرم با بازگشت انرژی بالا', en: 'Soft foam with high energy return' },
    price: 139, category: 'running', ribbon: 'new',
    colorways: [C.glacier, C.cobalt, C.midnight], sizes: adultSizes, silhouette: 'runner',
    images: images('hero', 'glacier'), rating: 4.6, reviews: 88, has3d: true,
  },
  {
    id: 'runner-a3', slug: 'runner-a3', name: { fa: 'رانر ای‌تری', en: 'Runner A3' },
    tagline: { fa: 'مناسب مسیرهای شهری', en: 'Made for city runs' },
    price: 149, compareAt: 179, category: 'running',
    colorways: [C.olive, C.sand, C.bone], sizes: adultSizes, silhouette: 'runner',
    images: images('hero', 'olive'), rating: 4.5, reviews: 63, has3d: true,
  },
  {
    id: 'court-b1', slug: 'court-b1', name: { fa: 'کورت بی‌وان', en: 'Court B1' },
    tagline: { fa: 'کلاسیک تنیس، تمام‌روز', en: 'Classic court, all day' },
    price: 109, category: 'court',
    colorways: [C.bone, C.crimson, C.midnight], sizes: adultSizes, silhouette: 'court',
    images: images('hero', 'bone'), rating: 4.7, reviews: 302, has3d: true,
  },
  {
    id: 'court-b2', slug: 'court-b2', name: { fa: 'کورت بی‌تو', en: 'Court B2' },
    tagline: { fa: 'چرم مات با دوخت مینیمال', en: 'Matte leather, minimal stitching' },
    price: 119, category: 'court', ribbon: 'new',
    colorways: [C.midnight, C.bone, C.sand], sizes: adultSizes, silhouette: 'court',
    images: images('hero', 'midnight'), rating: 4.4, reviews: 51, has3d: true,
  },
  {
    id: 'court-b3', slug: 'court-b3', name: { fa: 'کورت بی‌تری', en: 'Court B3' },
    tagline: { fa: 'رنگ شنی، مناسب تابستان', en: 'Sand tones for warm days' },
    price: 115, category: 'court',
    colorways: [C.sand, C.olive, C.bone], sizes: adultSizes, silhouette: 'court',
    images: images('hero', 'sand'), rating: 4.3, reviews: 41, has3d: true,
  },
  {
    id: 'high-c1', slug: 'high-c1', name: { fa: 'های سی‌وان', en: 'High C1' },
    tagline: { fa: 'ساق‌بلند با پنجه چرمی', en: 'High-top with a leather toe' },
    price: 169, category: 'high', ribbon: 'bestseller',
    colorways: [C.onyx, C.wheat, C.midnight], sizes: adultSizes, silhouette: 'high',
    images: images('hero', 'onyx'), rating: 4.9, reviews: 176, has3d: true,
  },
  {
    id: 'high-c2', slug: 'high-c2', name: { fa: 'های سی‌تو', en: 'High C2' },
    tagline: { fa: 'کبالت عمیق، مناسب استریت', en: 'Deep cobalt for the street' },
    price: 179, compareAt: 199, category: 'high',
    colorways: [C.cobalt, C.onyx, C.bone], sizes: adultSizes, silhouette: 'high',
    images: images('hero', 'cobalt'), rating: 4.5, reviews: 74, has3d: true,
  },
  {
    id: 'high-c3', slug: 'high-c3', name: { fa: 'های سی‌تری', en: 'High C3' },
    tagline: { fa: 'گندمی با پاشنه تقویت‌شده', en: 'Wheat with a reinforced heel' },
    price: 175, category: 'high',
    colorways: [C.wheat, C.olive, C.sand], sizes: adultSizes, silhouette: 'high',
    images: images('hero', 'wheat'), rating: 4.6, reviews: 58, has3d: true,
  },
  {
    id: 'kids-d1', slug: 'kids-d1', name: { fa: 'کیدز دی‌وان', en: 'Kids D1' },
    tagline: { fa: 'سبک و راحت برای مدرسه', en: 'Light and easy for school days' },
    price: 79, category: 'kids',
    colorways: [C.bubblegum, C.aqua, C.bone], sizes: kidSizes, silhouette: 'kids',
    images: images('hero', 'bubblegum'), rating: 4.7, reviews: 122, has3d: true,
  },
  {
    id: 'kids-d2', slug: 'kids-d2', name: { fa: 'کیدز دی‌تو', en: 'Kids D2' },
    tagline: { fa: 'بند کشی، پوشیدن آسان', en: 'Elastic laces, easy on' },
    price: 82, category: 'kids', ribbon: 'new',
    colorways: [C.aqua, C.sunbeam, C.bubblegum], sizes: kidSizes, silhouette: 'kids',
    images: images('hero', 'aqua'), rating: 4.5, reviews: 66, has3d: true,
  },
  {
    id: 'kids-d3', slug: 'kids-d3', name: { fa: 'کیدز دی‌تری', en: 'Kids D3' },
    tagline: { fa: 'زرد آفتابی، مناسب بازی', en: 'Sunbeam yellow, made to play' },
    price: 85, compareAt: 95, category: 'kids',
    colorways: [C.sunbeam, C.aqua, C.bubblegum], sizes: kidSizes, silhouette: 'kids',
    images: images('hero', 'sunbeam'), rating: 4.4, reviews: 38, has3d: true,
  },
];

export type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'popular';

export type ProductQuery = {
  category?: CategoryId | 'all';
  color?: string;
  size?: number;
  min?: number;
  max?: number;
  q?: string;
  sort?: SortKey;
};

export function queryProducts(query: ProductQuery): Product[] {
  const { category = 'all', color, size, min, max, q, sort = 'newest' } = query;
  let list = products.slice();

  if (category !== 'all') list = list.filter((p) => p.category === category);
  if (color) list = list.filter((p) => p.colorways.some((c) => c.id === color));
  if (size) list = list.filter((p) => p.sizes.includes(size));
  if (typeof min === 'number') list = list.filter((p) => p.price >= min);
  if (typeof max === 'number') list = list.filter((p) => p.price <= max);
  if (q) {
    const needle = q.trim().toLowerCase();
    list = list.filter((p) =>
      p.name.fa.includes(needle) || p.name.en.toLowerCase().includes(needle) || p.slug.includes(needle));
  }

  switch (sort) {
    case 'price_asc': list.sort((a, b) => a.price - b.price); break;
    case 'price_desc': list.sort((a, b) => b.price - a.price); break;
    case 'popular': list.sort((a, b) => b.reviews - a.reviews); break;
    default: list.sort((a, b) => Number(b.ribbon === 'new') - Number(a.ribbon === 'new'));
  }
  return list;
}

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function categoryCounts(): Record<CategoryId, number> {
  return categories.reduce((acc, c) => {
    acc[c.id] = products.filter((p) => p.category === c.id).length;
    return acc;
  }, {} as Record<CategoryId, number>);
}

/** All colourways across the catalog, used by the filter swatches. */
export const allColorways = [...new Map(
  products.flatMap((p) => p.colorways).map((c) => [c.id, c]),
).values()];

export const priceRange = {
  min: Math.min(...products.map((p) => p.price)),
  max: Math.max(...products.map((p) => p.price)),
};
