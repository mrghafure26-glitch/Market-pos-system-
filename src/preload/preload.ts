import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc-channels';
import type { PosApi, UpdaterStatusPayload } from '../shared/api';

const posApi: PosApi = {
  // Auth
  login: (input) => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN, input),

  // Products
  getProducts: () => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_GET_ALL),
  searchProducts: (query) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_SEARCH, query),
  getProductById: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_GET_BY_ID, id),
  getProductByBarcode: (barcode) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_GET_BY_BARCODE, barcode),
  addProduct: (input) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_ADD, input),
  updateProduct: (id, input) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_UPDATE, { id, ...input }),
  deleteProduct: (id) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_DELETE, id),
  checkBarcodeExists: (barcode, excludeId) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_CHECK_BARCODE, { barcode, excludeId }),
  getProductsStats: () => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_GET_STATS),
  restockProduct: (input) => ipcRenderer.invoke(IPC_CHANNELS.PRODUCTS_RESTOCK, input),

  // Sales
  processSale: (input) => ipcRenderer.invoke(IPC_CHANNELS.SALES_PROCESS, input),
  getAllSales: (filters) => ipcRenderer.invoke(IPC_CHANNELS.SALES_GET_ALL, filters),
  getSaleDetails: (saleId) => ipcRenderer.invoke(IPC_CHANNELS.SALES_GET_DETAILS, saleId),
  getSalesSummary: (filters) => ipcRenderer.invoke(IPC_CHANNELS.SALES_GET_SUMMARY, filters),
  refundSale: (input) => ipcRenderer.invoke(IPC_CHANNELS.SALES_REFUND, input),
  printReceipt: (saleId) => ipcRenderer.invoke(IPC_CHANNELS.SALES_PRINT_RECEIPT, saleId),
  exportSalesCsv: (filters) => ipcRenderer.invoke(IPC_CHANNELS.SALES_EXPORT_CSV, filters),
  getCashiers: () => ipcRenderer.invoke(IPC_CHANNELS.SALES_GET_CASHIERS),

  // Returns
  getSaleForReturn: (saleId) => ipcRenderer.invoke(IPC_CHANNELS.RETURNS_GET_SALE_FOR_RETURN, saleId),
  processReturn: (input) => ipcRenderer.invoke(IPC_CHANNELS.RETURNS_PROCESS, input),
  getAllReturns: (filters) => ipcRenderer.invoke(IPC_CHANNELS.RETURNS_GET_ALL, filters),
  getReturnsSummary: (filters) => ipcRenderer.invoke(IPC_CHANNELS.RETURNS_GET_SUMMARY, filters),

  // Customers & Debts
  getAllCustomers: () => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_GET_ALL),
  searchCustomers: (query) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_SEARCH, query),
  getCustomerById: (id) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_GET_BY_ID, id),
  addCustomer: (input) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_ADD, input),
  updateCustomer: (id, input) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_UPDATE, { id, ...input }),
  deleteCustomer: (id) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_DELETE, id),
  addDebtTransaction: (input) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_ADD_TRANSACTION, input),
  getCustomerTransactions: (customerId) => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_GET_TRANSACTIONS, customerId),
  getCustomersStats: () => ipcRenderer.invoke(IPC_CHANNELS.CUSTOMERS_GET_STATS),

  // Suppliers
  getAllSuppliers: () => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_GET_ALL),
  searchSuppliers: (query) => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_SEARCH, query),
  getSupplierById: (id) => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_GET_BY_ID, id),
  addSupplier: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_ADD, input),
  updateSupplier: (id, input) => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_UPDATE, { id, ...input }),
  deleteSupplier: (id) => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_DELETE, id),
  getSuppliersStats: () => ipcRenderer.invoke(IPC_CHANNELS.SUPPLIERS_GET_STATS),

  // Reports
  getDailySalesByRange: (startDate, endDate) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_DAILY_SERIES, { startDate, endDate }),
  getTopSellingProducts: (limit, startDate, endDate) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_TOP_PRODUCTS, { limit, startDate, endDate }),
  getSalesByCategory: (startDate, endDate) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_CATEGORY_STATS, { startDate, endDate }),
  getSalesStats: (startDate, endDate) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_SALES_STATS, { startDate, endDate }),
  getReturnsStats: (startDate, endDate) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_RETURNS_STATS, { startDate, endDate }),
  getProfitAnalytics: (range) => ipcRenderer.invoke(IPC_CHANNELS.REPORTS_GET_PROFIT_ANALYTICS, range),

  // Settings
  changePassword: (input) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CHANGE_PASSWORD, input),
  backupDatabase: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_BACKUP_DB),
  vacuumDatabase: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_VACUUM_DB),
  getDatabaseInfo: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_DB_INFO),
  exportDatabase: () => ipcRenderer.invoke(IPC_CHANNELS.DB_EXPORT),
  importDatabase: () => ipcRenderer.invoke(IPC_CHANNELS.DB_IMPORT),
  relaunchApp: () => ipcRenderer.invoke(IPC_CHANNELS.DB_RELAUNCH),
};

// Safely expose to renderer without leaking Node.js primitives
contextBridge.exposeInMainWorld('posApi', posApi);

// Optional silent printing bridge for packaged Electron POS
contextBridge.exposeInMainWorld('electronPrint', {
  getPrinters: () => ipcRenderer.invoke('pos:get-printers'),
  printSilent: (options?: { silent?: boolean; deviceName?: string }) =>
    ipcRenderer.invoke('pos:print-silent', options),
});

// Auto-updater bridge (NSIS installed builds)
contextBridge.exposeInMainWorld('electronUpdater', {
  getInfo: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_GET_INFO),
  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_CHECK),
  downloadUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_DOWNLOAD),
  installUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_INSTALL),
  onStatus: (callback: (payload: UpdaterStatusPayload) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: UpdaterStatusPayload) => {
      callback(payload);
    };
    ipcRenderer.on(IPC_CHANNELS.UPDATER_STATUS, listener);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UPDATER_STATUS, listener);
    };
  },
});
