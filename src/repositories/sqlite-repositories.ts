import { getDb } from '../database/connection';
import type {
  User,
  Product,
  Sale,
  Customer,
  Supplier,
  DebtTransaction,
} from '../models';
import type {
  IUserRepository,
  IProductRepository,
  ISaleRepository,
  ICustomerRepository,
  ISupplierRepository,
  IReturnRepository,
} from './index';

export class SqliteUserRepository implements IUserRepository {
  findByUsername(username: string): User | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, username, password, role, full_name FROM users WHERE username = ?')
      .get(username) as User | undefined;
    return row || null;
  }

  findById(id: number): User | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, username, password, role, full_name FROM users WHERE id = ?')
      .get(id) as User | undefined;
    return row || null;
  }

  updatePassword(userId: number, passwordHash: string): void {
    const db = getDb();
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(passwordHash, userId);
  }

  countUsers(): number {
    const db = getDb();
    const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    return row ? row.count : 0;
  }

  createDefaultAdmin(passwordHash: string): void {
    const db = getDb();
    db.prepare(
      'INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)'
    ).run('admin', passwordHash, 'admin', 'Admin');
  }
}

export class SqliteProductRepository implements IProductRepository {
  getAll(): Product[] {
    const db = getDb();
    return db.prepare('SELECT * FROM products ORDER BY id DESC').all() as Product[];
  }

  search(query: string): Product[] {
    const db = getDb();
    const like = `%${query}%`;
    return db
      .prepare(
        'SELECT * FROM products WHERE name LIKE ? OR barcode LIKE ? OR category = ? ORDER BY id DESC'
      )
      .all(like, like, query) as Product[];
  }

  findById(id: number): Product | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Product | undefined;
    return row || null;
  }

  findByBarcode(barcode: string): Product | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM products WHERE barcode = ?').get(barcode) as Product | undefined;
    return row || null;
  }

  checkBarcodeExists(barcode: string, excludeId?: number): boolean {
    const db = getDb();
    let query = 'SELECT id FROM products WHERE barcode = ?';
    const params: (string | number)[] = [barcode];
    if (excludeId !== undefined) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const row = db.prepare(query).get(...params);
    return !!row;
  }

  create(
    name: string,
    barcode: string,
    price: number,
    quantity: number,
    category: string,
    costPrice = 0
  ): number {
    const db = getDb();
    const info = db
      .prepare('INSERT INTO products (name, barcode, price, cost_price, quantity, category) VALUES (?, ?, ?, ?, ?, ?)')
      .run(name, barcode, price, costPrice, quantity, category);
    return Number(info.lastInsertRowid);
  }

  update(
    id: number,
    name: string,
    barcode: string,
    price: number,
    quantity: number,
    category: string,
    costPrice = 0
  ): void {
    const db = getDb();
    db.prepare('UPDATE products SET name = ?, barcode = ?, price = ?, cost_price = ?, quantity = ?, category = ? WHERE id = ?')
      .run(name, barcode, price, costPrice, quantity, category, id);
  }

  restock(id: number, addedQty: number, newCostPrice?: number): Product | null {
    const db = getDb();
    const costParam = newCostPrice !== undefined ? newCostPrice : null;
    const info = db
      .prepare('UPDATE products SET quantity = quantity + ?, cost_price = COALESCE(?, cost_price) WHERE id = ?')
      .run(addedQty, costParam, id);
    if (info.changes === 0) return null;
    return this.findById(id);
  }

  delete(id: number): void {
    const db = getDb();
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
  }

  getStats(lowStockThreshold = 10): { total_count: number; low_stock_count: number; total_value: number } {
    const db = getDb();
    const row = db
      .prepare(`
        SELECT
          COUNT(*) as total_count,
          COALESCE(SUM(CASE WHEN quantity < ? THEN 1 ELSE 0 END), 0) as low_stock_count,
          COALESCE(SUM(price * quantity), 0) as total_value
        FROM products
      `)
      .get(lowStockThreshold) as { total_count: number; low_stock_count: number; total_value: number } | undefined;

    return {
      total_count: row ? row.total_count : 0,
      low_stock_count: row ? row.low_stock_count : 0,
      total_value: row ? row.total_value : 0,
    };
  }
}

export class SqliteSaleRepository implements ISaleRepository {
  createSaleHeader(date: string, total: number, userId: number, paymentMethod: string): number {
    const db = getDb();
    const info = db
      .prepare('INSERT INTO sales (date, total, user_id, payment_method, status) VALUES (?, ?, ?, ?, ?)')
      .run(date, total, userId, paymentMethod, 'completed');
    return Number(info.lastInsertRowid);
  }

  createSaleItem(
    saleId: number,
    productId: number,
    productName: string,
    quantity: number,
    unitPrice: number,
    totalPrice: number,
    costPrice = 0
  ): void {
    const db = getDb();
    db.prepare(
      'INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, cost_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(saleId, productId, productName, quantity, unitPrice, costPrice, totalPrice);
  }

  decrementProductStock(productId: number, quantity: number): void {
    const db = getDb();
    db.prepare('UPDATE products SET quantity = quantity - ? WHERE id = ?').run(quantity, productId);
  }

  incrementProductStock(productId: number, quantity: number): void {
    const db = getDb();
    db.prepare('UPDATE products SET quantity = quantity + ? WHERE id = ?').run(quantity, productId);
  }

  getSaleById(saleId: number): Sale | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId) as Sale | undefined;
    return row || null;
  }

  getSaleDetails(saleId: number): { id: number; date: string; total: number; payment_method: string; cashier: string; items: any[] } | null {
    const db = getDb();
    const sale = db
      .prepare(`
        SELECT s.id, s.date, s.total, s.payment_method, COALESCE(u.full_name, '') as cashier
        FROM sales s
        LEFT JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
      `)
      .get(saleId) as { id: number; date: string; total: number; payment_method: string; cashier: string } | undefined;

    if (!sale) return null;

    const items = db
      .prepare(`
        SELECT product_name as name, quantity, unit_price, total_price as total
        FROM sale_items
        WHERE sale_id = ?
        ORDER BY id
      `)
      .all(saleId);

    return {
      ...sale,
      items,
    };
  }

  getAllSales(filters?: Record<string, unknown>): any[] {
    const db = getDb();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filters) {
      if (filters.search) {
        conditions.push('s.id = ?');
        params.push(Number(filters.search));
      }
      if (filters.start_date) {
        conditions.push('DATE(s.date) >= ?');
        params.push(String(filters.start_date));
      }
      if (filters.end_date) {
        conditions.push('DATE(s.date) <= ?');
        params.push(String(filters.end_date));
      }
      if (filters.cashier_id) {
        conditions.push('s.user_id = ?');
        params.push(Number(filters.cashier_id));
      }
      if (filters.payment_method) {
        conditions.push('s.payment_method = ?');
        params.push(String(filters.payment_method));
      }
      if (filters.min_total !== undefined && filters.min_total !== '') {
        conditions.push('s.total >= ?');
        params.push(Number(filters.min_total));
      }
      if (filters.max_total !== undefined && filters.max_total !== '') {
        conditions.push('s.total <= ?');
        params.push(Number(filters.max_total));
      }
      if (filters.status) {
        conditions.push('s.status = ?');
        params.push(String(filters.status));
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        s.id,
        s.date,
        s.total,
        s.payment_method,
        u.full_name as cashier,
        COALESCE(s.status, 'completed') as status,
        COUNT(si.id) as item_count
      FROM sales s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN sale_items si ON s.id = si.sale_id
      ${whereClause}
      GROUP BY s.id
      ORDER BY s.date DESC
    `;

    return db.prepare(query).all(...params);
  }

  getSalesSummary(filters?: Record<string, unknown>): any {
    const db = getDb();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filters) {
      if (filters.search) {
        conditions.push('s.id = ?');
        params.push(Number(filters.search));
      }
      if (filters.start_date) {
        conditions.push('DATE(s.date) >= ?');
        params.push(String(filters.start_date));
      }
      if (filters.end_date) {
        conditions.push('DATE(s.date) <= ?');
        params.push(String(filters.end_date));
      }
      if (filters.cashier_id) {
        conditions.push('s.user_id = ?');
        params.push(Number(filters.cashier_id));
      }
      if (filters.payment_method) {
        conditions.push('s.payment_method = ?');
        params.push(String(filters.payment_method));
      }
      if (filters.min_total !== undefined && filters.min_total !== '') {
        conditions.push('s.total >= ?');
        params.push(Number(filters.min_total));
      }
      if (filters.max_total !== undefined && filters.max_total !== '') {
        conditions.push('s.total <= ?');
        params.push(Number(filters.max_total));
      }
      if (filters.status) {
        conditions.push('s.status = ?');
        params.push(String(filters.status));
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        COALESCE(SUM(total), 0) AS total_sales,
        COUNT(*) AS total_count,
        COALESCE(AVG(total), 0) AS avg_sale,
        COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total ELSE 0 END), 0) AS cash_total,
        COALESCE(SUM(CASE WHEN payment_method = 'card' THEN total ELSE 0 END), 0) AS card_total,
        COALESCE(SUM(CASE WHEN status = 'refunded' THEN total ELSE 0 END), 0) AS refunded_total,
        COUNT(CASE WHEN status = 'refunded' THEN 1 END) AS refunded_count
      FROM sales s
      ${whereClause}
    `;

    const row = db.prepare(query).get(...params);
    return row || {
      total_sales: 0,
      total_count: 0,
      avg_sale: 0,
      cash_total: 0,
      card_total: 0,
      refunded_total: 0,
      refunded_count: 0,
    };
  }

  updateStatus(saleId: number, status: string): void {
    const db = getDb();
    db.prepare('UPDATE sales SET status = ? WHERE id = ?').run(status, saleId);
  }

  createRefundRecord(saleId: number, refundDate: string, reason: string, refundedBy: number): void {
    const db = getDb();
    db.prepare('INSERT INTO refunds (sale_id, refund_date, reason, refunded_by) VALUES (?, ?, ?, ?)').run(
      saleId,
      refundDate,
      reason,
      refundedBy
    );
  }

  getRefundDetails(saleId: number): any {
    const db = getDb();
    return (
      db
        .prepare(`
          SELECT r.refund_date, r.reason, u.full_name as refunded_by
          FROM refunds r
          JOIN users u ON r.refunded_by = u.id
          WHERE r.sale_id = ?
        `)
        .get(saleId) || null
    );
  }

  getCashiers(): Array<{ id: number; name: string }> {
    const db = getDb();
    return db
      .prepare(`
        SELECT DISTINCT u.id, u.full_name as name
        FROM users u
        JOIN sales s ON u.id = s.user_id
        ORDER BY u.full_name
      `)
      .all() as Array<{ id: number; name: string }>;
  }
}

export class SqliteCustomerRepository implements ICustomerRepository {
  getAll(): Customer[] {
    const db = getDb();
    return db
      .prepare(`
        SELECT id, name, COALESCE(phone, '') as phone, COALESCE(address, '') as address, COALESCE(debt, 0) as debt
        FROM customers
        ORDER BY debt DESC, name ASC
      `)
      .all() as Customer[];
  }

  search(query: string): Customer[] {
    const db = getDb();
    if (!query.trim()) return this.getAll();
    const like = `%${query}%`;
    return db
      .prepare(`
        SELECT id, name, COALESCE(phone, '') as phone, COALESCE(address, '') as address, COALESCE(debt, 0) as debt
        FROM customers
        WHERE name LIKE ? OR phone LIKE ?
        ORDER BY name ASC
      `)
      .all(like, like) as Customer[];
  }

  findById(id: number): Customer | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, name, COALESCE(phone, \'\') as phone, COALESCE(address, \'\') as address, COALESCE(debt, 0) as debt FROM customers WHERE id = ?')
      .get(id) as Customer | undefined;
    return row || null;
  }

  create(name: string, phone: string, address: string): number {
    const db = getDb();
    const info = db
      .prepare('INSERT INTO customers (name, phone, address, debt) VALUES (?, ?, ?, 0)')
      .run(name, phone || '', address || '');
    return Number(info.lastInsertRowid);
  }

  update(id: number, name: string, phone: string, address: string): void {
    const db = getDb();
    db.prepare('UPDATE customers SET name = ?, phone = ?, address = ? WHERE id = ?').run(
      name,
      phone || '',
      address || '',
      id
    );
  }

  delete(id: number): void {
    const db = getDb();
    db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  }

  checkNameExists(name: string, excludeId?: number): boolean {
    const db = getDb();
    let query = 'SELECT COUNT(*) as count FROM customers WHERE name = ?';
    const params: (string | number)[] = [name];
    if (excludeId !== undefined) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const row = db.prepare(query).get(...params) as { count: number };
    return row.count > 0;
  }

  addDebtTransaction(customerId: number, amount: number, date: string, note: string, userId: number): number {
    const db = getDb();
    const info = db
      .prepare('INSERT INTO debt_transactions (customer_id, amount, date, note, user_id) VALUES (?, ?, ?, ?, ?)')
      .run(customerId, amount, date, note, userId);
    return Number(info.lastInsertRowid);
  }

  updateDebt(customerId: number, amountDelta: number): void {
    const db = getDb();
    db.prepare('UPDATE customers SET debt = debt + ? WHERE id = ?').run(amountDelta, customerId);
  }

  getTransactions(customerId: number): DebtTransaction[] {
    const db = getDb();
    return db
      .prepare(`
        SELECT
          dt.id,
          dt.customer_id,
          dt.amount,
          dt.date,
          COALESCE(dt.note, '') as note,
          dt.user_id,
          COALESCE(u.full_name, 'سیستەم') as user_name
        FROM debt_transactions dt
        LEFT JOIN users u ON dt.user_id = u.id
        WHERE dt.customer_id = ?
        ORDER BY dt.date DESC, dt.id DESC
      `)
      .all(customerId) as DebtTransaction[];
  }

  getStats(): { total_customers: number; customers_with_debt: number; total_active_debts: number } {
    const db = getDb();
    const row = db
      .prepare(`
        SELECT
          COUNT(*) as total_customers,
          COALESCE(SUM(CASE WHEN debt > 0 THEN 1 ELSE 0 END), 0) as customers_with_debt,
          COALESCE(SUM(CASE WHEN debt > 0 THEN debt ELSE 0 END), 0) as total_active_debts
        FROM customers
      `)
      .get() as { total_customers: number; customers_with_debt: number; total_active_debts: number } | undefined;

    return {
      total_customers: row ? row.total_customers : 0,
      customers_with_debt: row ? row.customers_with_debt : 0,
      total_active_debts: row ? row.total_active_debts : 0,
    };
  }
}

export class SqliteSupplierRepository implements ISupplierRepository {
  getAll(): Supplier[] {
    const db = getDb();
    return db
      .prepare(`
        SELECT id, name, COALESCE(phone, '') as phone, COALESCE(address, '') as address, COALESCE(products, '') as products
        FROM suppliers
        ORDER BY name ASC
      `)
      .all() as Supplier[];
  }

  search(query: string): Supplier[] {
    const db = getDb();
    if (!query.trim()) return this.getAll();
    const like = `%${query}%`;
    return db
      .prepare(`
        SELECT id, name, COALESCE(phone, '') as phone, COALESCE(address, '') as address, COALESCE(products, '') as products
        FROM suppliers
        WHERE name LIKE ? OR phone LIKE ?
        ORDER BY name ASC
      `)
      .all(like, like) as Supplier[];
  }

  findById(id: number): Supplier | null {
    const db = getDb();
    const row = db
      .prepare('SELECT id, name, COALESCE(phone, \'\') as phone, COALESCE(address, \'\') as address, COALESCE(products, \'\') as products FROM suppliers WHERE id = ?')
      .get(id) as Supplier | undefined;
    return row || null;
  }

  create(name: string, phone: string, address: string, products: string): number {
    const db = getDb();
    const info = db
      .prepare('INSERT INTO suppliers (name, phone, address, products) VALUES (?, ?, ?, ?)')
      .run(name, phone || '', address || '', products || '');
    return Number(info.lastInsertRowid);
  }

  update(id: number, name: string, phone: string, address: string, products: string): void {
    const db = getDb();
    db.prepare('UPDATE suppliers SET name = ?, phone = ?, address = ?, products = ? WHERE id = ?').run(
      name,
      phone || '',
      address || '',
      products || '',
      id
    );
  }

  delete(id: number): void {
    const db = getDb();
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  }

  checkNameExists(name: string, excludeId?: number): boolean {
    const db = getDb();
    let query = 'SELECT COUNT(*) as count FROM suppliers WHERE name = ?';
    const params: (string | number)[] = [name];
    if (excludeId !== undefined) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const row = db.prepare(query).get(...params) as { count: number };
    return row.count > 0;
  }

  getStats(): { total_suppliers: number } {
    const db = getDb();
    const row = db.prepare('SELECT COUNT(*) as total_suppliers FROM suppliers').get() as { total_suppliers: number };
    return { total_suppliers: row ? row.total_suppliers : 0 };
  }
}

export class SqliteReturnRepository implements IReturnRepository {
  getReturnedQuantity(saleItemId: number): number {
    const db = getDb();
    const row = db
      .prepare('SELECT COALESCE(SUM(quantity), 0) as total FROM returns WHERE sale_item_id = ?')
      .get(saleItemId) as { total: number } | undefined;
    return row ? row.total : 0;
  }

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
  ): number {
    const db = getDb();
    const info = db
      .prepare(`
        INSERT INTO returns (
          sale_id, sale_item_id, product_id, product_name,
          quantity, unit_price, total_refund, reason, note,
          return_date, returned_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        saleId,
        saleItemId,
        productId,
        productName,
        quantity,
        unitPrice,
        totalRefund,
        reason,
        note,
        returnDate,
        returnedBy
      );
    return Number(info.lastInsertRowid);
  }

  getAllReturns(startDate?: string, endDate?: string, saleId?: number): any[] {
    const db = getDb();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (startDate) {
      conditions.push('DATE(r.return_date) >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('DATE(r.return_date) <= ?');
      params.push(endDate);
    }
    if (saleId) {
      conditions.push('r.sale_id = ?');
      params.push(saleId);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        r.id,
        r.sale_id,
        r.product_name,
        r.quantity,
        r.unit_price,
        r.total_refund,
        COALESCE(r.reason, '') as reason,
        COALESCE(r.note, '') as note,
        r.return_date,
        COALESCE(u.full_name, 'سیستەم') as returned_by_name
      FROM returns r
      LEFT JOIN users u ON r.returned_by = u.id
      ${where}
      ORDER BY r.return_date DESC, r.id DESC
    `;

    return db.prepare(query).all(...params);
  }

  getReturnsSummary(startDate?: string, endDate?: string): { total_returns: number; total_amount: number; total_items: number } {
    const db = getDb();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (startDate) {
      conditions.push('DATE(return_date) >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('DATE(return_date) <= ?');
      params.push(endDate);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        COUNT(*) as total_returns,
        COALESCE(SUM(total_refund), 0) as total_amount,
        COALESCE(SUM(quantity), 0) as total_items
      FROM returns
      ${where}
    `;

    const row = db.prepare(query).get(...params) as { total_returns: number; total_amount: number; total_items: number } | undefined;
    return {
      total_returns: row ? row.total_returns : 0,
      total_amount: row ? row.total_amount : 0,
      total_items: row ? row.total_items : 0,
    };
  }
}
