import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseManager, getDb } from '../database/connection';
import {
  userRepository,
  productRepository,
  saleRepository,
  customerRepository,
  returnRepository,
} from '../repositories';
import type { SafeUser } from '../models';
import type {
  LoginInput,
  ProcessSaleInput,
  RefundSaleInput,
  ProcessReturnInput,
  DebtTransactionInput,
  ChangePasswordInput,
} from '../shared/schemas';
import type {
  IAuthService,
  ISaleService,
  IReturnService,
  IDebtService,
  IReportService,
  IMaintenanceService,
} from './index';

function formatDate(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export class AuthService implements IAuthService {
  hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password, 'utf8').digest('hex');
  }

  async validateUser(input: LoginInput): Promise<{ success: boolean; user?: SafeUser; error?: string }> {
    try {
      const user = userRepository.findByUsername(input.username);
      if (!user) {
        console.warn(
          `[Auth] Login failed: user "${input.username}" not found (total users in DB: ${userRepository.countUsers()}).`
        );
        return { success: false, error: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە!' };
      }
      const hashed = this.hashPassword(input.password);
      if (user.password !== hashed) {
        console.warn(`[Auth] Login failed: password hash mismatch for user "${input.username}".`);
        return { success: false, error: 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە!' };
      }
      const safeUser: SafeUser = {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name,
      };
      console.info(`[Auth] Login succeeded for user "${user.username}" (role: ${user.role}).`);
      return { success: true, user: safeUser };
    } catch (err: any) {
      console.error('[Auth] Login error during database lookup:', err?.message || err);
      return { success: false, error: err.message || 'هەڵەیەک ڕوویدا لە کاتی چوونەژوورەوە' };
    }
  }
}

export class SaleService implements ISaleService {
  async processSale(input: ProcessSaleInput): Promise<{ success: boolean; saleId?: number; error?: string }> {
    const db = getDb();
    if (!input.cart_items || input.cart_items.length === 0) {
      return { success: false, error: 'سەبەتە بەتاڵە - هیچ بەرهەمێک هەڵنەبژێردراوە' };
    }

    try {
      const processTransaction = db.transaction(() => {
        // Calculate total
        const total = input.cart_items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const now = formatDate();

        // 1. Check stock for all items first and snapshot cost_price
        const productCostMap = new Map<number, number>();
        for (const item of input.cart_items) {
          const product = productRepository.findById(item.product_id);
          if (!product) {
            throw new Error(`بەرهەم نەدۆزرایەوە: ${item.name}`);
          }
          if (product.quantity < item.quantity) {
            throw new Error(
              `بڕی کافی نییە بۆ: ${item.name} (لە کۆگا: ${product.quantity}, داواکراو: ${item.quantity})`
            );
          }
          productCostMap.set(item.product_id, Number(product.cost_price ?? 0));
        }

        // 2. Insert sale record
        const saleId = saleRepository.createSaleHeader(now, total, input.user_id, input.payment_method);

        // 3. Insert sale items & decrement stock
        for (const item of input.cart_items) {
          saleRepository.createSaleItem(
            saleId,
            item.product_id,
            item.name,
            item.quantity,
            item.price,
            item.price * item.quantity,
            productCostMap.get(item.product_id) ?? 0
          );
          saleRepository.decrementProductStock(item.product_id, item.quantity);
        }

        return saleId;
      });

      const saleId = processTransaction();
      return { success: true, saleId };
    } catch (err: any) {
      return { success: false, error: err.message || 'نەتوانرا فرۆشتن تەواو بکرێت' };
    }
  }

  async refundSale(input: RefundSaleInput): Promise<{ success: boolean; error?: string }> {
    const db = getDb();
    try {
      const refundTransaction = db.transaction(() => {
        const sale = saleRepository.getSaleById(input.sale_id);
        if (!sale) {
          throw new Error(`فرۆشتن نەدۆزرایەوە: ${input.sale_id}`);
        }
        if (sale.status === 'refunded') {
          throw new Error('ئەم فرۆشتنە پێشتر گەڕاوەتەوە');
        }

        // Get sale items
        const details = saleRepository.getSaleDetails(input.sale_id);
        if (!details || !details.items) {
          throw new Error('هیچ بەرهەمێک نەدۆزرایەوە');
        }

        const rawItems = db
          .prepare('SELECT id, product_id, quantity FROM sale_items WHERE sale_id = ?')
          .all(input.sale_id) as Array<{ id: number; product_id: number; quantity: number }>;

        for (const item of rawItems) {
          const alreadyReturned = returnRepository.getReturnedQuantity(item.id);
          const qtyToReturn = item.quantity - alreadyReturned;
          if (qtyToReturn > 0) {
            saleRepository.incrementProductStock(item.product_id, qtyToReturn);
          }
        }

        saleRepository.updateStatus(input.sale_id, 'refunded');
        const now = formatDate();
        saleRepository.createRefundRecord(input.sale_id, now, input.reason || '', input.user_id);
      });

      refundTransaction();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'نەتوانرا گەڕاندنەوە ئەنجام بدرێت' };
    }
  }

  async generateReceipt(saleId: number): Promise<{ success: boolean; path?: string; receiptText?: string; error?: string }> {
    try {
      const details = saleRepository.getSaleDetails(saleId);
      if (!details) {
        return { success: false, error: 'وەسڵ نەدۆزرایەوە' };
      }

      const separator = '------------------------------------------';
      const lines = [
        '               مارکێت POS                 ',
        '        سیستەمی فڕۆشتنی بازاڕ             ',
        separator,
        `ژمارەی وەسڵ: #${details.id}`,
        `بەروار: ${details.date}`,
        `کاشێر: ${details.cashier || 'Admin'}`,
        `شێوازی پارەدان: ${details.payment_method === 'cash' ? 'کاش' : 'کارت'}`,
        separator,
        'کاڵا                     بڕ    نرخ       کۆ',
        separator,
      ];

      for (const item of details.items) {
        const name = (item.name || '').padEnd(20).substring(0, 20);
        const qty = String(item.quantity).padStart(4);
        const price = Number(item.unit_price).toLocaleString().padStart(8);
        const total = Number(item.total).toLocaleString().padStart(8);
        lines.push(`${name} ${qty} ${price} ${total}`);
      }

      lines.push(separator);
      lines.push(`کۆی گشتی: ${Number(details.total).toLocaleString()} دینار`);
      lines.push(separator);
      lines.push('          سوپاس بۆ سەردانەکەتان          ');
      lines.push('               بەخێربێنەوە                 ');

      const receiptText = lines.join('\n');
      const receiptsDir = path.resolve(process.cwd(), 'receipts');
      if (!fs.existsSync(receiptsDir)) {
        fs.mkdirSync(receiptsDir, { recursive: true });
      }
      const filePath = path.join(receiptsDir, `receipt_${saleId}.txt`);
      fs.writeFileSync(filePath, receiptText, 'utf8');

      return { success: true, path: filePath, receiptText };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

export class ReturnService implements IReturnService {
  async getSaleForReturn(saleId: number): Promise<any> {
    const db = getDb();
    const sale = db
      .prepare(`
        SELECT s.id, s.date, s.total, s.payment_method, COALESCE(s.status, 'completed') as status, u.full_name as cashier
        FROM sales s
        LEFT JOIN users u ON s.user_id = u.id
        WHERE s.id = ?
      `)
      .get(saleId) as any;

    if (!sale) {
      throw new Error(`وەسڵ نەدۆزرایەوە: #${saleId}`);
    }
    if (sale.status === 'refunded') {
      throw new Error(`وەسڵ #${saleId} پێشتر بە تەواوی گەڕاوەتەوە`);
    }

    const itemsRaw = db
      .prepare(`
        SELECT
          si.id as sale_item_id,
          si.product_id,
          si.product_name,
          si.quantity as sold_quantity,
          si.unit_price,
          si.total_price,
          COALESCE((SELECT SUM(r.quantity) FROM returns r WHERE r.sale_item_id = si.id), 0) as returned_quantity
        FROM sale_items si
        WHERE si.sale_id = ?
        ORDER BY si.id ASC
      `)
      .all(saleId) as any[];

    const items = itemsRaw.map((item) => {
      const remaining = item.sold_quantity - item.returned_quantity;
      return {
        sale_item_id: item.sale_item_id,
        product_id: item.product_id,
        product_name: item.product_name,
        sold_quantity: item.sold_quantity,
        returned_quantity: item.returned_quantity,
        remaining_quantity: Math.max(0, remaining),
        unit_price: item.unit_price,
        total_price: item.total_price,
      };
    });

    return {
      ...sale,
      items,
    };
  }

  async processReturn(input: ProcessReturnInput): Promise<{ success: boolean; count?: number; error?: string }> {
    const db = getDb();
    const itemsToReturn = input.items.filter((i) => i.quantity > 0);
    if (itemsToReturn.length === 0) {
      return { success: false, error: 'هیچ کاڵایەک هەڵنەبژێردراوە بۆ گەڕاندنەوە' };
    }

    try {
      const returnTransaction = db.transaction(() => {
        const sale = db.prepare('SELECT id, status FROM sales WHERE id = ?').get(input.sale_id) as any;
        if (!sale) {
          throw new Error(`وەسڵ نەدۆزرایەوە: #${input.sale_id}`);
        }
        if (sale.status === 'refunded') {
          throw new Error(`وەسڵ #${input.sale_id} پێشتر بە تەواوی گەڕاوەتەوە`);
        }

        const now = formatDate();
        const returnIds: number[] = [];

        for (const item of itemsToReturn) {
          const alreadyReturned = returnRepository.getReturnedQuantity(item.sale_item_id);
          const soldRow = db.prepare('SELECT quantity FROM sale_items WHERE id = ?').get(item.sale_item_id) as any;
          if (!soldRow) {
            throw new Error(`هێڵی وەسڵ نەدۆزرایەوە: ${item.sale_item_id}`);
          }

          const soldQty = soldRow.quantity;
          const remaining = soldQty - alreadyReturned;

          if (item.quantity > remaining) {
            throw new Error(
              `ناتوانرێت ${item.quantity} دانە بگەڕێتەوە. تەنها ${remaining} دانە ماوە: ${item.product_name}`
            );
          }

          const totalRefund = item.quantity * item.unit_price;
          const retId = returnRepository.createReturn(
            input.sale_id,
            item.sale_item_id,
            item.product_id,
            item.product_name,
            item.quantity,
            item.unit_price,
            totalRefund,
            input.reason,
            input.note || '',
            now,
            input.user_id
          );
          returnIds.push(retId);

          saleRepository.incrementProductStock(item.product_id, item.quantity);
        }

        return returnIds.length;
      });

      const count = returnTransaction();
      return { success: true, count };
    } catch (err: any) {
      return { success: false, error: err.message || 'نەتوانرا گەڕاندنەوە تۆمار بکرێت' };
    }
  }
}

export class DebtService implements IDebtService {
  async recordTransaction(input: DebtTransactionInput): Promise<{ success: boolean; id?: number; error?: string }> {
    const db = getDb();
    try {
      const debtTx = db.transaction(() => {
        const customer = customerRepository.findById(input.customer_id);
        if (!customer) {
          throw new Error(`کڕیار نەدۆزرایەوە: ${input.customer_id}`);
        }

        const now = formatDate();
        const txId = customerRepository.addDebtTransaction(
          input.customer_id,
          input.amount,
          now,
          input.note,
          input.user_id
        );

        customerRepository.updateDebt(input.customer_id, input.amount);
        return txId;
      });

      const id = debtTx();
      return { success: true, id };
    } catch (err: any) {
      return { success: false, error: err.message || 'نەتوانرا مامەڵە تۆمار بکرێت' };
    }
  }
}

export class ReportService implements IReportService {
  async getSalesStats(startDate?: string, endDate?: string): Promise<any> {
    const db = getDb();
    const conditions: string[] = [];
    const params: string[] = [];

    if (startDate) {
      conditions.push('date >= ?');
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      conditions.push('date <= ?');
      params.push(`${endDate} 23:59:59`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        COALESCE(SUM(total), 0) as total_sales,
        COUNT(*) as sale_count,
        COALESCE(AVG(total), 0) as avg_sale,
        COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total ELSE 0 END), 0) as cash_sales,
        COALESCE(SUM(CASE WHEN payment_method = 'card' THEN total ELSE 0 END), 0) as card_sales
      FROM sales
      ${where}
    `;

    const row = db.prepare(query).get(...params) as any;
    return row || { total_sales: 0, sale_count: 0, avg_sale: 0, cash_sales: 0, card_sales: 0 };
  }

  async getDailySalesSeries(startDate: string, endDate: string): Promise<any[]> {
    const db = getDb();
    const query = `
      SELECT
        DATE(date) as date,
        COALESCE(SUM(total), 0) as total,
        COUNT(*) as count
      FROM sales
      WHERE date >= ? AND date <= ?
      GROUP BY DATE(date)
      ORDER BY DATE(date) ASC
    `;

    return db.prepare(query).all(`${startDate} 00:00:00`, `${endDate} 23:59:59`) as any[];
  }

  async getTopSellingProducts(limit = 5, startDate?: string, endDate?: string): Promise<any[]> {
    const db = getDb();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (startDate) {
      conditions.push('s.date >= ?');
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      conditions.push('s.date <= ?');
      params.push(`${endDate} 23:59:59`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        si.product_name,
        SUM(si.quantity) as quantity_sold,
        SUM(si.total_price) as total_revenue
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      ${where}
      GROUP BY si.product_name
      ORDER BY total_revenue DESC
      LIMIT ?
    `;

    params.push(limit);
    return db.prepare(query).all(...params) as any[];
  }

  async getCategoryStats(startDate?: string, endDate?: string): Promise<any[]> {
    const db = getDb();
    const conditions: string[] = [];
    const params: string[] = [];

    if (startDate) {
      conditions.push('s.date >= ?');
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      conditions.push('s.date <= ?');
      params.push(`${endDate} 23:59:59`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        p.category,
        SUM(si.total_price) as category_total
      FROM sale_items si
      JOIN sales s ON si.sale_id = s.id
      JOIN products p ON si.product_id = p.id
      ${where}
      GROUP BY p.category
      ORDER BY category_total DESC
    `;

    const results = db.prepare(query).all(...params) as any[];
    const grandTotal = results.reduce((sum, r) => sum + r.category_total, 0);

    return results.map((r) => ({
      category: r.category,
      total: r.category_total,
      percentage: grandTotal > 0 ? Number(((r.category_total / grandTotal) * 100).toFixed(1)) : 0,
    }));
  }

  async getProfitAnalytics(range: 'daily' | 'weekly' | 'monthly' = 'daily'): Promise<{
    summary: { totalRevenue: number; totalCost: number; netProfit: number; marginPercent: number };
    series: Array<{ label: string; revenue: number; cost: number; profit: number; margin: number }>;
  }> {
    const db = getDb();
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatStart = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 00:00:00`;

    let startDateStr: string;
    let groupExpr: string;
    if (range === 'weekly') {
      const d = new Date(now);
      d.setDate(now.getDate() - 56);
      startDateStr = formatStart(d);
      groupExpr = "strftime('%Y-W%W', s.date)";
    } else if (range === 'monthly') {
      const d = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      startDateStr = formatStart(d);
      groupExpr = "strftime('%Y-%m', s.date)";
    } else {
      const d = new Date(now);
      d.setDate(now.getDate() - 13);
      startDateStr = formatStart(d);
      groupExpr = 'DATE(s.date)';
    }

    const rows = db
      .prepare(
        `
        SELECT
          ${groupExpr} as period,
          COALESCE(SUM(si.total_price), 0) as revenue,
          COALESCE(SUM(COALESCE(si.cost_price, 0) * si.quantity), 0) as cost
        FROM sale_items si
        JOIN sales s ON si.sale_id = s.id
        WHERE COALESCE(s.status, 'completed') != 'refunded'
          AND s.date >= ?
        GROUP BY period
        ORDER BY period ASC
      `
      )
      .all(startDateStr) as Array<{ period: string; revenue: number; cost: number }>;

    let totalRevenue = 0;
    let totalCost = 0;

    const series = rows.map((row) => {
      const revenue = Number(row.revenue) || 0;
      const cost = Number(row.cost) || 0;
      const profit = revenue - cost;
      const margin = revenue > 0 && Number.isFinite(profit / revenue)
        ? Number(((profit / revenue) * 100).toFixed(1))
        : 0;

      totalRevenue += revenue;
      totalCost += cost;

      const label =
        range === 'daily' && row.period.length >= 10
          ? row.period.slice(5)
          : row.period;

      return { label, revenue, cost, profit, margin };
    });

    const netProfit = totalRevenue - totalCost;
    const marginPercent =
      totalRevenue > 0 && Number.isFinite(netProfit / totalRevenue)
        ? Number(((netProfit / totalRevenue) * 100).toFixed(1))
        : 0;

    return {
      summary: {
        totalRevenue,
        totalCost,
        netProfit,
        marginPercent,
      },
      series,
    };
  }

  async exportSalesToCsv(filePath: string, filters?: Record<string, unknown>): Promise<number> {
    const sales = saleRepository.getAllSales(filters);
    const header = '\uFEFFکۆد,بەروار,کۆی گشتی,پارەدان,کاشێر,بارودۆخ,ژمارەی بەرهەم\n';
    const rows = sales.map(
      (s) => `${s.id},"${s.date}",${s.total},"${s.payment_method}","${s.cashier}","${s.status}",${s.item_count}`
    );
    fs.writeFileSync(filePath, header + rows.join('\n'), 'utf8');
    return sales.length;
  }
}

export class MaintenanceService implements IMaintenanceService {
  async changePassword(input: ChangePasswordInput): Promise<{ success: boolean; error?: string }> {
    const auth = new AuthService();
    const user = userRepository.findById(input.user_id);
    if (!user) {
      return { success: false, error: 'بەکارهێنەر نەدۆزرایەوە' };
    }
    if (user.password !== auth.hashPassword(input.old_password)) {
      return { success: false, error: 'وشەی نهێنی ئێستا هەڵەیە' };
    }
    userRepository.updatePassword(input.user_id, auth.hashPassword(input.new_password));
    return { success: true };
  }

  async backupDatabase(): Promise<{ success: boolean; path?: string; error?: string }> {
    try {
      const dbPath = path.resolve(process.cwd(), 'pos_database.db');
      const backupDir = path.resolve(process.cwd(), 'backups');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }
      const pad = (n: number) => String(n).padStart(2, '0');
      const d = new Date();
      const filename = `pos_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.db`;
      const targetPath = path.join(backupDir, filename);

      fs.copyFileSync(dbPath, targetPath);
      return { success: true, path: targetPath };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  async vacuumDatabase(): Promise<{ success: boolean; error?: string }> {
    try {
      const db = getDb();
      db.exec('VACUUM');
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  async getDatabaseInfo(): Promise<{ size_mb: number; file_path: string; backup_count: number }> {
    const dbPath = DatabaseManager.getDatabasePath();
    let sizeMb = 0;
    if (fs.existsSync(dbPath)) {
      const stats = fs.statSync(dbPath);
      sizeMb = Number((stats.size / (1024 * 1024)).toFixed(2));
    }
    const backupDir = path.join(path.dirname(dbPath), 'backups');
    let backupCount = 0;
    if (fs.existsSync(backupDir)) {
      backupCount = fs.readdirSync(backupDir).filter((f) => f.endsWith('.db')).length;
    }
    return {
      size_mb: sizeMb,
      file_path: dbPath,
      backup_count: backupCount,
    };
  }
}
