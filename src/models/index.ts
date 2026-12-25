/**
 * Domain entity models reflecting the SQLite database schema
 */

export interface User {
  id: number;
  username: string;
  password?: string; // SHA-256 hash, omitted in session/renderer
  role: string;
  full_name: string;
}

export type SafeUser = Omit<User, 'password'>;

export interface Product {
  id: number;
  name: string;
  barcode: string;
  price: number;
  cost_price?: number;
  quantity: number;
  category: string;
}

export interface Sale {
  id: number;
  date: string; // YYYY-MM-DD HH:MM:SS
  total: number;
  user_id: number;
  payment_method: 'cash' | 'card';
  status: 'completed' | 'refunded';
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  cost_price?: number;
  total_price: number;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  debt: number;
}

export interface DebtTransaction {
  id: number;
  customer_id: number;
  amount: number; // positive = new debt, negative = repayment
  date: string; // YYYY-MM-DD HH:MM:SS
  note: string;
  user_id: number;
  user_name?: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string;
  address: string;
  products: string; // notes / products provided
}

export interface Return {
  id: number;
  sale_id: number;
  sale_item_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_refund: number;
  reason?: string;
  note?: string;
  return_date: string; // YYYY-MM-DD HH:MM:SS
  returned_by: number;
  returned_by_name?: string;
}

export interface Refund {
  id: number;
  sale_id: number;
  refund_date: string; // YYYY-MM-DD HH:MM:SS
  reason?: string;
  refunded_by: number;
  refunded_by_name?: string;
}
