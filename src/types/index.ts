export type FragranceCategory = 'Feminino' | 'Masculino' | 'Unissex';
export type BottleSize = '30ml' | '50ml' | '100ml';
export type OrderStatus = 'Pendente' | 'Confirmado' | 'Enviado' | 'Entregue' | 'Cancelado';
export type CouponType = 'percent' | 'fixed';

export interface Product {
  id: string;
  name: string;
  inspiration?: string;
  shortDescription: string;
  longDescription: string;
  category: FragranceCategory;
  price30ml: number;
  price50ml: number;
  price100ml: number;
  stock30ml: number;
  stock50ml: number;
  stock100ml: number;
  bottle30mlUrl?: string;
  bottle50mlUrl?: string;
  bottle100mlUrl?: string;
  active: boolean;
  featured?: boolean;
  batchCode?: string;
  manufactureDate?: string;
  expiryDate?: string;
  olfactoryNotes?: string;
  salesCount?: number;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: FragranceCategory;
  size: BottleSize;
  unitPrice: number;
  quantity: number;
  bottleUrl: string;
}

export interface CustomerAddress {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  size: BottleSize;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerUid?: string;
  customerName: string;
  customerPhone: string;
  addressSummary: string;
  address?: CustomerAddress;
  notes?: string;
  couponCode?: string;
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  itemCount: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  expiresAt?: string;
  singleUse: boolean;
  usedCount: number;
  active: boolean;
}

export interface SiteSettings {
  brandTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  whatsappNumber: string;
  whatsappMessageTemplate: string;
  logoUrl: string;
  heroBannerUrl: string;
  bottle30mlUrl: string;
  bottle50mlUrl: string;
  bottle100mlUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  accentColor: string;
  updatedAt?: string;
}
