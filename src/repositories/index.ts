import type { User, Product, Sale, Customer, Supplier, DebtTransaction } from '../models';

export interface IUserRepository {
  findByUsername(username: string): User | null;
  findById(id: number): User | null;
  updatePassword(userId: number, passwordHash: string): void;
  countUsers(): number;
  createDefaultAdmin(passwordHash: string): void;
}

export interface IProductRepository {
  getAll(): Product[];
  search(query: string): Product[];
  findById(id: number): Product | null;
  findByBarcode(barcode: string): Product | null;
  checkBarcodeExists(barcode: string, excludeId?: number): boolean;
  create(name: string, barcode: string, price: number, quantity: number, category: string, costPrice?: number): number;
  update(id: number, name: string, barcode: string, price: number, quantity: number, category: string, costPrice?: number): void;
  restock(id: number, addedQty: number, newCostPrice?: number): Product | null;
  delete(id: number): void;
  getStats(lowStockThreshold: number): { total_count: number; low_stock_count: number; total_value: number };
}

export interface ISaleRepository {
  createSaleHeader(date: string, total: number, userId: number, paymentMethod: string): number;
  createSaleItem(saleId: number, productId: number, productName: string, quantity: number, unitPrice: number, totalPrice: number, costPrice?: number): void;
  decrementProductStock(productId: number, quantity: number): void;
  incrementProductStock(productId: number, quantity: number): void;
  getSaleById(saleId: number): Sale | null;
  getSaleDetails(saleId: number): { id: number; date: string; total: number; payment_method: string; cashier: string; items: any[] } | null;
  getAllSales(filters?: Record<string, unknown>): any[];
  getSalesSummary(filters?: Record<string, unknown>): any;
  updateStatus(saleId: number, status: string): void;
  createRefundRecord(saleId: number, refundDate: string, reason: string, refundedBy: number): void;
  getRefundDetails(saleId: number): any;
  getCashiers(): Array<{ id: number; name: string }>;
}

export interface ICustomerRepository {
  getAll(): Customer[];
  search(query: string): Customer[];
  findById(id: number): Customer | null;
  create(name: string, phone: string, address: string): number;
  update(id: number, name: string, phone: string, address: string): void;
  delete(id: number): void;
  checkNameExists(name: string, excludeId?: number): boolean;
  addDebtTransaction(customerId: number, amount: number, date: string, note: string, userId: number): number;
  updateDebt(customerId: number, amountDelta: number): void;
  getTransactions(customerId: number): DebtTransaction[];
  getStats(): { total_customers: number; customers_with_debt: number; total_active_debts: number };
}

export interface ISupplierRepository {
  getAll(): Supplier[];
  search(query: string): Supplier[];
  findById(id: number): Supplier | null;
  create(name: string, phone: string, address: string, products: string): number;
  update(id: number, name: string, phone: string, address: string, products: string): void;
  delete(id: number): void;
  checkNameExists(name: string, excludeId?: number): boolean;
  getStats(): { total_suppliers: number };
}

export interface IReturnRepository {
  getReturnedQuantity(saleItemId: number): number;
  createReturn(
    saleId: number,
    saleItemId: number,
    productId: number,
    productName: string,
    quantity: number,
    unitPrice: number,
    totalRefund: number,
    reason: string,
    note: string,
    returnDate: string,
    returnedBy: number
  ): number;
  getAllReturns(startDate?: string, endDate?: string, saleId?: number): any[];
  getReturnsSummary(startDate?: string, endDate?: string): { total_returns: number; total_amount: number; total_items: number };
}

export * from './sqlite-repositories';

import {
  SqliteUserRepository,
  SqliteProductRepository,
  SqliteSaleRepository,
  SqliteCustomerRepository,
  SqliteSupplierRepository,
  SqliteReturnRepository,
} from './sqlite-repositories';

export const userRepository = new SqliteUserRepository();
export const productRepository = new SqliteProductRepository();
export const saleRepository = new SqliteSaleRepository();
export const customerRepository = new SqliteCustomerRepository();
export const supplierRepository = new SqliteSupplierRepository();
export const returnRepository = new SqliteReturnRepository();
