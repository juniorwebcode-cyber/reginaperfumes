import type { BottleSize, Product, SiteSettings } from '../types/index.ts';

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function getPriceForSize(product: Product, size: BottleSize): number {
  if (size === '30ml') return product.price30ml;
  if (size === '50ml') return product.price50ml;
  return product.price100ml;
}

export function getStockForSize(product: Product, size: BottleSize): number {
  if (size === '30ml') return product.stock30ml;
  if (size === '50ml') return product.stock50ml;
  return product.stock100ml;
}

export function getBottleUrlForSize(
  product: Product,
  size: BottleSize,
  settings: SiteSettings
): string {
  if (size === '30ml') {
    return product.bottle30mlUrl || settings.bottle30mlUrl;
  }
  if (size === '50ml') {
    return product.bottle50mlUrl || settings.bottle50mlUrl;
  }
  return product.bottle100mlUrl || settings.bottle100mlUrl;
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `rp-${Date.now()}`;
}
