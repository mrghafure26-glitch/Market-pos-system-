import type { SafeUser, Product, Sale, Customer, Supplier, Return, DebtTransaction } from '../models';
import type {
  LoginInput,
  ProductInput,
  RestockProductInput,
  ProcessSaleInput,
  RefundSaleInput,
  ProcessReturnInput,
  CustomerInput,
  DebtTransactionInput,
  SupplierInput,
  ChangePasswordInput,
} from './schemas';

export interface PosApi {
  // Auth
  login: (input: LoginInput) => Promise<{ success: boolean; user?: SafeUser; error?: string }>;
  
  // Products
  getProducts: () => Promise<Product[]>;
  searchProducts: (query: string) => Promise<Product[]>;
  getProductById: (id: number) => Promise<Product | null>;
  getProductByBarcode: (barcode: string) => Promise<Product | null>;
  addProduct: (input: ProductInput) => Promise<{ success: boolean; id?: number; error?: string }>;
  updateProduct: (id: number, input: ProductInput) => Promise<{ success: boolean; error?: string }>;
  deleteProduct: (id: number) => Promise<{ success: boolean; error?: string }>;
  checkBarcodeExists: (barcode: string, excludeId?: number) => Promise<boolean>;
  getProductsStats: () => Promise<{ total_count: number; low_stock_count: number; total_value: number }>;
  restockProduct: (input: RestockProductInput) => Promise<{ success: boolean; product?: Product; error?: string }>;

  // Sales
  processSale: (input: ProcessSaleInput) => Promise<{ success: boolean; saleId?: number; error?: string }>;
  getAllSales: (filters?: Record<string, unknown>) => Promise<Sale[]>;
  getSaleDetails: (saleId: number) => Promise<any>;
  getSalesSummary: (filters?: Record<string, unknown>) => Promise<any>;
  refundSale: (input: RefundSaleInput) => Promise<{ success: boolean; error?: string }>;
  printReceipt: (saleId: number) => Promise<{ success: boolean; path?: string; receiptText?: string; error?: string }>;
  exportSalesCsv: (filters?: Record<string, unknown>) => Promise<{ success: boolean; count?: number; path?: string; error?: string }>;
  getCashiers: () => Promise<Array<{ id: number; name: string }>>;

  // Returns
  getSaleForReturn: (saleId: number) => Promise<any>;
  processReturn: (input: ProcessReturnInput) => Promise<{ success: boolean; count?: number; error?: string }>;
  getAllReturns: (filters?: { startDate?: string; endDate?: string; saleId?: number }) => Promise<Return[]>;
  getReturnsSummary: (filters?: { startDate?: string; endDate?: string }) => Promise<{ total_returns: number; total_amount: number; total_items: number }>;

  // Customers & Debts
  getAllCustomers: () => Promise<Customer[]>;
  searchCustomers: (query: string) => Promise<Customer[]>;
  getCustomerById: (id: number) => Promise<Customer | null>;
  addCustomer: (input: CustomerInput) => Promise<{ success: boolean; id?: number; error?: string }>;
  updateCustomer: (id: number, input: CustomerInput) => Promise<{ success: boolean; error?: string }>;
  deleteCustomer: (id: number) => Promise<{ success: boolean; error?: string }>;
  addDebtTransaction: (input: DebtTransactionInput) => Promise<{ success: boolean; id?: number; error?: string }>;
  getCustomerTransactions: (customerId: number) => Promise<DebtTransaction[]>;
  getCustomersStats: () => Promise<{ total_customers: number; customers_with_debt: number; total_active_debts: number }>;

  // Suppliers
  getAllSuppliers: () => Promise<Supplier[]>;
  searchSuppliers: (query: string) => Promise<Supplier[]>;
  getSupplierById: (id: number) => Promise<Supplier | null>;
  addSupplier: (input: SupplierInput) => Promise<{ success: boolean; id?: number; error?: string }>;
  updateSupplier: (id: number, input: SupplierInput) => Promise<{ success: boolean; error?: string }>;
  deleteSupplier: (id: number) => Promise<{ success: boolean; error?: string }>;
  getSuppliersStats: () => Promise<{ total_suppliers: number }>;

  // Reports
  getDailySalesByRange: (startDate: string, endDate: string) => Promise<Array<{ date: string; total: number; count: number }>>;
  getTopSellingProducts: (limit?: number, startDate?: string, endDate?: string) => Promise<Array<{ product_name: string; quantity_sold: number; total_revenue: number }>>;
  getSalesByCategory: (startDate?: string, endDate?: string) => Promise<Array<{ category: string; total: number; percentage: number }>>;
  getSalesStats: (startDate?: string, endDate?: string) => Promise<any>;
  getReturnsStats: (startDate?: string, endDate?: string) => Promise<any>;
  getProfitAnalytics: (range: 'daily' | 'weekly' | 'monthly') => Promise<{
    summary: {
      totalRevenue: number;
      totalCost: number;
      netProfit: number;
      marginPercent: number;
    };
    series: Array<{
      label: string;
      revenue: number;
      cost: number;
      profit: number;
      margin: number;
    }>;
  }>;

  // Settings
  changePassword: (input: ChangePasswordInput) => Promise<{ success: boolean; error?: string }>;
  backupDatabase: () => Promise<{ success: boolean; path?: string; error?: string }>;
  vacuumDatabase: () => Promise<{ success: boolean; error?: string }>;
  getDatabaseInfo: () => Promise<{ size_mb: number; file_path: string; backup_count: number }>;
  exportDatabase: () => Promise<{
    success: boolean;
    canceled?: boolean;
    path?: string;
    timestamp?: string;
    error?: string;
  }>;
  importDatabase: () => Promise<{
    success: boolean;
    canceled?: boolean;
    path?: string;
    safetyBackupPath?: string;
    timestamp?: string;
    error?: string;
  }>;
  relaunchApp: () => Promise<void>;
}

export interface ElectronPrinterInfo {
  name: string;
  displayName: string;
  isDefault: boolean;
}

export interface ElectronPrintApi {
  getPrinters: () => Promise<ElectronPrinterInfo[]>;
  printSilent: (options?: {
    silent?: boolean;
    deviceName?: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

export type UpdaterStatusState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'
  | 'unsupported';

export interface UpdaterStatusPayload {
  status: UpdaterStatusState;
  currentVersion: string;
  availableVersion?: string;
  progress?: number;
  transferredBytes?: number;
  totalBytes?: number;
  bytesPerSecond?: number;
  message?: string;
  backupPath?: string;
  isPackaged: boolean;
  isPortable: boolean;
  isNsisInstalled: boolean;
  canAutoUpdate: boolean;
}

export interface ElectronUpdaterApi {
  getInfo: () => Promise<UpdaterStatusPayload>;
  checkForUpdates: () => Promise<{ success: boolean; unsupported?: boolean; error?: string }>;
  downloadUpdate: () => Promise<{ success: boolean; error?: string }>;
  installUpdate: () => Promise<{ success: boolean; backupPath?: string; error?: string }>;
  onStatus: (callback: (payload: UpdaterStatusPayload) => void) => () => void;
}

declare global {
  interface Window {
    posApi: PosApi;
    electronPrint?: ElectronPrintApi;
    electronUpdater?: ElectronUpdaterApi;
  }
}
