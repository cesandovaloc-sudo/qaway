export interface StoreTenant {
  id: string;
  slug: string;
  name: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  primaryColor?: string;
  accentColor?: string;
  whatsapp?: string | null;
  email?: string | null;
  isPublished?: boolean;
  canManage?: boolean;
}

export interface StoreCategory {
  id: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  parentId?: string | null;
}

export interface StoreProduct {
  id: string;
  slug: string;
  sku?: string | null;
  name: string;
  brand?: string | null;
  description?: string | null;
  categorySlug: string;
  categoryName?: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  images: string[];
  variants?: { type: string; options: string[] }[];
  tags?: string[];
}

export interface StoreBanner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface StoreHomeData {
  tenant: StoreTenant;
  banners: StoreBanner[];
  categories: StoreCategory[];
  featured: StoreProduct[];
  offers: StoreProduct[];
}

export interface StoreCategoryPageData {
  tenant: StoreTenant;
  categories: StoreCategory[];
  category: StoreCategory;
  products: StoreProduct[];
  total: number;
}

export interface StoreProductPageData {
  tenant: StoreTenant;
  categories: StoreCategory[];
  product: StoreProduct | null;
  related: StoreProduct[];
}

export interface StoreSearchResult {
  tenant: StoreTenant;
  categories: StoreCategory[];
  products: StoreProduct[];
  total: number;
  q: string;
}

// El shape del carrito es único en el Hub: se re-exporta el tipo de la
// librería compartida en vez de redeclararlo (regla C-03 de docs/13).
export type { CartItem } from '../../../y-librerías/4-Carrito/cart.types';
