import type { SafeUser } from '../models';
import type {
  LoginInput,
  ProcessSaleInput,
  RefundSaleInput,
  ProcessReturnInput,
  DebtTransactionInput,
  ChangePasswordInput,
} from '../shared/schemas';

export interface IAuthService {
  validateUser(input: LoginInput): Promise<{ success: boolean; user?: SafeUser; error?: string }>;
  hashPassword(password: string): string;
}

export interface ISaleService {
  processSale(input: ProcessSaleInput): Promise<{ success: boolean; saleId?: number; error?: string }>;
  refundSale(input: RefundSaleInput): Promise<{ success: boolean; error?: string }>;
  generateReceipt(saleId: number): Promise<{ success: boolean; path?: string; receiptText?: string; error?: string }>;
}

export interface IReturnService {
  getSaleForReturn(saleId: number): Promise<any>;
  processReturn(input: ProcessReturnInput): Promise<{ success: boolean; count?: number; error?: string }>;
}

export interface IDebtService {
  recordTransaction(input: DebtTransactionInput): Promise<{ success: boolean; id?: number; error?: string }>;
}

export interface ProfitAnalyticsPoint {
  label: string;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
}

export interface ProfitAnalyticsResult {
  summary: {
    totalRevenue: number;
    totalCost: number;
    netProfit: number;
    marginPercent: number;
  };
  series: ProfitAnalyticsPoint[];
}

export interface IReportService {
  getSalesStats(startDate?: string, endDate?: string): Promise<any>;
  getDailySalesSeries(startDate: string, endDate: string): Promise<any[]>;
  getTopSellingProducts(limit?: number, startDate?: string, endDate?: string): Promise<any[]>;
  getCategoryStats(startDate?: string, endDate?: string): Promise<any[]>;
  getProfitAnalytics(range: 'daily' | 'weekly' | 'monthly'): Promise<ProfitAnalyticsResult>;
  exportSalesToCsv(filePath: string, filters?: Record<string, unknown>): Promise<number>;
}

export interface IMaintenanceService {
  changePassword(input: ChangePasswordInput): Promise<{ success: boolean; error?: string }>;
  backupDatabase(): Promise<{ success: boolean; path?: string; error?: string }>;
  vacuumDatabase(): Promise<{ success: boolean; error?: string }>;
  getDatabaseInfo(): Promise<{ size_mb: number; file_path: string; backup_count: number }>;
}

export * from './app-services';

import {
  AuthService,
  SaleService,
  ReturnService,
  DebtService,
  ReportService,
  MaintenanceService,
} from './app-services';

export const authService = new AuthService();
export const saleService = new SaleService();
export const returnService = new ReturnService();
export const debtService = new DebtService();
export const reportService = new ReportService();
export const maintenanceService = new MaintenanceService();
