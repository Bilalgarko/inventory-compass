export type AppRole = 'admin' | 'staff';
export type StockMovementType = 'IN' | 'OUT' | 'SALE';
export type PaymentMethod = 'cash' | 'transfer' | 'pos';

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  low_stock_threshold: number;
  barcode: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
  category?: Category;
}

export interface Sale {
  id: string;
  user_id: string | null;
  subtotal: number;
  discount: number;
  tax: number;
  total_amount: number;
  payment_method: PaymentMethod;
  notes: string | null;
  receipt_number: string;
  created_at: string;
  sale_items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface StockMovement {
  id: string;
  product_id: string;
  type: StockMovementType;
  quantity: number;
  reference_id: string | null;
  notes: string | null;
  user_id: string | null;
  created_at: string;
  product?: Product;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
