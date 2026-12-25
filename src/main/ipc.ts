import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'path';
import { exportDatabaseToFile, importDatabaseFromFile } from '../database';
import { IPC_CHANNELS } from '../shared/ipc-channels';
import {
  LoginSchema,
  ProductInputSchema,
  RestockProductSchema,
  ProcessSaleSchema,
  RefundSaleSchema,
  ProcessReturnSchema,
  CustomerInputSchema,
  DebtTransactionSchema,
  SupplierInputSchema,
  ChangePasswordSchema,
} from '../shared/schemas';
import {
  authService,
  saleService,
  returnService,
  debtService,
  reportService,
  maintenanceService,
} from '../services';
import {
  productRepository,
  saleRepository,
  customerRepository,
  supplierRepository,
  returnRepository,
} from '../repositories';

export function registerIpcHandlers(): void {
  // -------------------------------------------------------------
  // Authentication
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.AUTH_LOGIN, async (_event, rawInput) => {
    const parse = LoginSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return authService.validateUser(parse.data);
  });

  ipcMain.handle(IPC_CHANNELS.AUTH_VALIDATE_SESSION, async () => {
    return { success: true };
  });

  // -------------------------------------------------------------
  // Products
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.PRODUCTS_GET_ALL, async () => {
    return productRepository.getAll();
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_SEARCH, async (_event, query: string) => {
    return productRepository.search(query || '');
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_GET_BY_ID, async (_event, id: number) => {
    return productRepository.findById(id);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_GET_BY_BARCODE, async (_event, barcode: string) => {
    return productRepository.findByBarcode(barcode);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_ADD, async (_event, rawInput) => {
    const parse = ProductInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (productRepository.checkBarcodeExists(parse.data.barcode)) {
      return { success: false, error: 'هەڵە: ئەم بارکۆدە پێشتر تۆمار کراوە' };
    }
    try {
      const id = productRepository.create(
        parse.data.name,
        parse.data.barcode,
        parse.data.price,
        parse.data.quantity,
        parse.data.category,
        parse.data.cost_price
      );
      return { success: true, id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_UPDATE, async (_event, { id, ...rawInput }: any) => {
    const parse = ProductInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (productRepository.checkBarcodeExists(parse.data.barcode, id)) {
      return { success: false, error: 'هەڵە: ئەم بارکۆدە پێشتر تۆمار کراوە' };
    }
    try {
      productRepository.update(
        id,
        parse.data.name,
        parse.data.barcode,
        parse.data.price,
        parse.data.quantity,
        parse.data.category,
        parse.data.cost_price
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_DELETE, async (_event, id: number) => {
    try {
      productRepository.delete(id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_CHECK_BARCODE, async (_event, { barcode, excludeId }: any) => {
    return productRepository.checkBarcodeExists(barcode, excludeId);
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_GET_STATS, async () => {
    return productRepository.getStats();
  });

  ipcMain.handle(IPC_CHANNELS.PRODUCTS_RESTOCK, async (_event, rawInput) => {
    const parse = RestockProductSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    try {
      const updated = productRepository.restock(
        parse.data.id,
        parse.data.addedQty,
        parse.data.newCostPrice
      );
      if (!updated) {
        return { success: false, error: 'هەڵە: بەرهەم نەدۆزرایەوە' };
      }
      return { success: true, product: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  // -------------------------------------------------------------
  // Sales & POS
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.SALES_PROCESS, async (_event, rawInput) => {
    const parse = ProcessSaleSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return saleService.processSale(parse.data);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_GET_ALL, async (_event, filters?: Record<string, unknown>) => {
    return saleRepository.getAllSales(filters);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_GET_DETAILS, async (_event, saleId: number) => {
    return saleRepository.getSaleDetails(saleId);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_GET_SUMMARY, async (_event, filters?: Record<string, unknown>) => {
    return saleRepository.getSalesSummary(filters);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_REFUND, async (_event, rawInput) => {
    const parse = RefundSaleSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return saleService.refundSale(parse.data);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_PRINT_RECEIPT, async (_event, saleId: number) => {
    return saleService.generateReceipt(saleId);
  });

  ipcMain.handle(IPC_CHANNELS.SALES_EXPORT_CSV, async (_event, filters?: Record<string, unknown>) => {
    try {
      const defaultPath = path.resolve(process.cwd(), `sales_export_${Date.now()}.csv`);
      const count = await reportService.exportSalesToCsv(defaultPath, filters);
      return { success: true, count, path: defaultPath };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SALES_GET_CASHIERS, async () => {
    return saleRepository.getCashiers();
  });

  // -------------------------------------------------------------
  // Returns
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.RETURNS_GET_SALE_FOR_RETURN, async (_event, saleId: number) => {
    try {
      const data = await returnService.getSaleForReturn(saleId);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.RETURNS_PROCESS, async (_event, rawInput) => {
    const parse = ProcessReturnSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return returnService.processReturn(parse.data);
  });

  ipcMain.handle(
    IPC_CHANNELS.RETURNS_GET_ALL,
    async (_event, filters?: { startDate?: string; endDate?: string; saleId?: number }) => {
      return returnRepository.getAllReturns(filters?.startDate, filters?.endDate, filters?.saleId);
    }
  );

  ipcMain.handle(IPC_CHANNELS.RETURNS_GET_SUMMARY, async (_event, filters?: { startDate?: string; endDate?: string }) => {
    return returnRepository.getReturnsSummary(filters?.startDate, filters?.endDate);
  });

  // -------------------------------------------------------------
  // Customers & Debts
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_GET_ALL, async () => {
    return customerRepository.getAll();
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_SEARCH, async (_event, query: string) => {
    return customerRepository.search(query || '');
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_GET_BY_ID, async (_event, id: number) => {
    return customerRepository.findById(id);
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_ADD, async (_event, rawInput) => {
    const parse = CustomerInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (customerRepository.checkNameExists(parse.data.name)) {
      return { success: false, error: 'هەڵە: ئەم ناوە پێشتر تۆمار کراوە' };
    }
    try {
      const id = customerRepository.create(parse.data.name, parse.data.phone, parse.data.address);
      return { success: true, id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_UPDATE, async (_event, { id, ...rawInput }: any) => {
    const parse = CustomerInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (customerRepository.checkNameExists(parse.data.name, id)) {
      return { success: false, error: 'هەڵە: ئەم ناوە پێشتر تۆمار کراوە' };
    }
    try {
      customerRepository.update(id, parse.data.name, parse.data.phone, parse.data.address);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_DELETE, async (_event, id: number) => {
    try {
      customerRepository.delete(id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_ADD_TRANSACTION, async (_event, rawInput) => {
    const parse = DebtTransactionSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return debtService.recordTransaction(parse.data);
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_GET_TRANSACTIONS, async (_event, customerId: number) => {
    return customerRepository.getTransactions(customerId);
  });

  ipcMain.handle(IPC_CHANNELS.CUSTOMERS_GET_STATS, async () => {
    return customerRepository.getStats();
  });

  // -------------------------------------------------------------
  // Suppliers
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_GET_ALL, async () => {
    return supplierRepository.getAll();
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_SEARCH, async (_event, query: string) => {
    return supplierRepository.search(query || '');
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_GET_BY_ID, async (_event, id: number) => {
    return supplierRepository.findById(id);
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_ADD, async (_event, rawInput) => {
    const parse = SupplierInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (supplierRepository.checkNameExists(parse.data.name)) {
      return { success: false, error: 'هەڵە: ئەم ناوە پێشتر تۆمار کراوە' };
    }
    try {
      const id = supplierRepository.create(
        parse.data.name,
        parse.data.phone,
        parse.data.address,
        parse.data.note
      );
      return { success: true, id };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_UPDATE, async (_event, { id, ...rawInput }: any) => {
    const parse = SupplierInputSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    if (supplierRepository.checkNameExists(parse.data.name, id)) {
      return { success: false, error: 'هەڵە: ئەم ناوە پێشتر تۆمار کراوە' };
    }
    try {
      supplierRepository.update(
        id,
        parse.data.name,
        parse.data.phone,
        parse.data.address,
        parse.data.note
      );
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_DELETE, async (_event, id: number) => {
    try {
      supplierRepository.delete(id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SUPPLIERS_GET_STATS, async () => {
    return supplierRepository.getStats();
  });

  // -------------------------------------------------------------
  // Reports
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_SALES_STATS, async (_event, { startDate, endDate }: any = {}) => {
    return reportService.getSalesStats(startDate, endDate);
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_DAILY_SERIES, async (_event, { startDate, endDate }: any) => {
    return reportService.getDailySalesSeries(startDate, endDate);
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_TOP_PRODUCTS, async (_event, { limit, startDate, endDate }: any = {}) => {
    return reportService.getTopSellingProducts(limit || 5, startDate, endDate);
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_CATEGORY_STATS, async (_event, { startDate, endDate }: any = {}) => {
    return reportService.getCategoryStats(startDate, endDate);
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_RETURNS_STATS, async (_event, { startDate, endDate }: any = {}) => {
    return returnRepository.getReturnsSummary(startDate, endDate);
  });

  ipcMain.handle(IPC_CHANNELS.REPORTS_GET_PROFIT_ANALYTICS, async (_event, range: 'daily' | 'weekly' | 'monthly' = 'daily') => {
    return reportService.getProfitAnalytics(range);
  });

  // -------------------------------------------------------------
  // Settings & Maintenance
  // -------------------------------------------------------------
  ipcMain.handle(IPC_CHANNELS.SETTINGS_CHANGE_PASSWORD, async (_event, rawInput) => {
    const parse = ChangePasswordSchema.safeParse(rawInput);
    if (!parse.success) {
      return { success: false, error: parse.error.errors[0]?.message };
    }
    return maintenanceService.changePassword(parse.data);
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_BACKUP_DB, async () => {
    return maintenanceService.backupDatabase();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_VACUUM_DB, async () => {
    return maintenanceService.vacuumDatabase();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_DB_INFO, async () => {
    return maintenanceService.getDatabaseInfo();
  });

  ipcMain.handle(IPC_CHANNELS.DB_EXPORT, async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = new Date();
    const defaultName = `market-pos-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.db`;

    let result: Electron.SaveDialogReturnValue;
    try {
      result = await dialog.showSaveDialog(win as BrowserWindow, {
        title: 'هەناردەکردنی بنکەی دراوە (Export SQLite Database)',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }],
      });
    } finally {
      if (win && !win.isDestroyed()) {
        win.focus();
        win.webContents.focus();
      }
    }

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true };
    }

    return exportDatabaseToFile(result.filePath);
  });

  ipcMain.handle(IPC_CHANNELS.DB_IMPORT, async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    let result: Electron.OpenDialogReturnValue;
    try {
      result = await dialog.showOpenDialog(win as BrowserWindow, {
        title: 'هاوردەکردنی بنکەی دراوە (Import SQLite Database)',
        properties: ['openFile'],
        filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }],
      });
    } finally {
      if (win && !win.isDestroyed()) {
        win.focus();
        win.webContents.focus();
      }
    }

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const safetyBackupDir = app.isPackaged
      ? path.join(app.getPath('userData'), 'backups')
      : path.resolve(process.cwd(), 'backups');

    return importDatabaseFromFile(result.filePaths[0], safetyBackupDir);
  });

  ipcMain.handle(IPC_CHANNELS.DB_RELAUNCH, async () => {
    app.relaunch();
    app.exit(0);
  });
}
