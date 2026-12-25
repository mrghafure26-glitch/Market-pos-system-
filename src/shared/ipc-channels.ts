/**
 * IPC Channel Names used for communication between Renderer and Main process.
 */
export const IPC_CHANNELS = {
  // Auth
  AUTH_LOGIN: 'auth:login',
  AUTH_VALIDATE_SESSION: 'auth:validate-session',

  // Products
  PRODUCTS_GET_ALL: 'products:get-all',
  PRODUCTS_SEARCH: 'products:search',
  PRODUCTS_GET_BY_ID: 'products:get-by-id',
  PRODUCTS_GET_BY_BARCODE: 'products:get-by-barcode',
  PRODUCTS_ADD: 'products:add',
  PRODUCTS_UPDATE: 'products:update',
  PRODUCTS_DELETE: 'products:delete',
  PRODUCTS_CHECK_BARCODE: 'products:check-barcode',
  PRODUCTS_GET_STATS: 'products:get-stats',
  PRODUCTS_RESTOCK: 'products:restock',

  // Sales
  SALES_PROCESS: 'sales:process',
  SALES_GET_ALL: 'sales:get-all',
  SALES_GET_DETAILS: 'sales:get-details',
  SALES_GET_SUMMARY: 'sales:get-summary',
  SALES_REFUND: 'sales:refund',
  SALES_EXPORT_CSV: 'sales:export-csv',
  SALES_PRINT_RECEIPT: 'sales:print-receipt',
  SALES_GET_CASHIERS: 'sales:get-cashiers',

  // Returns
  RETURNS_GET_SALE_FOR_RETURN: 'returns:get-sale-for-return',
  RETURNS_PROCESS: 'returns:process',
  RETURNS_GET_ALL: 'returns:get-all',
  RETURNS_GET_SUMMARY: 'returns:get-summary',

  // Customers & Debts
  CUSTOMERS_GET_ALL: 'customers:get-all',
  CUSTOMERS_SEARCH: 'customers:search',
  CUSTOMERS_GET_BY_ID: 'customers:get-by-id',
  CUSTOMERS_ADD: 'customers:add',
  CUSTOMERS_UPDATE: 'customers:update',
  CUSTOMERS_DELETE: 'customers:delete',
  CUSTOMERS_ADD_TRANSACTION: 'customers:add-transaction',
  CUSTOMERS_GET_TRANSACTIONS: 'customers:get-transactions',
  CUSTOMERS_GET_STATS: 'customers:get-stats',

  // Suppliers
  SUPPLIERS_GET_ALL: 'suppliers:get-all',
  SUPPLIERS_SEARCH: 'suppliers:search',
  SUPPLIERS_GET_BY_ID: 'suppliers:get-by-id',
  SUPPLIERS_ADD: 'suppliers:add',
  SUPPLIERS_UPDATE: 'suppliers:update',
  SUPPLIERS_DELETE: 'suppliers:delete',
  SUPPLIERS_GET_STATS: 'suppliers:get-stats',

  // Reports & Analytics
  REPORTS_GET_SALES_STATS: 'reports:get-sales-stats',
  REPORTS_GET_DAILY_SERIES: 'reports:get-daily-series',
  REPORTS_GET_TOP_PRODUCTS: 'reports:get-top-products',
  REPORTS_GET_CATEGORY_STATS: 'reports:get-category-stats',
  REPORTS_GET_RETURNS_STATS: 'reports:get-returns-stats',
  REPORTS_GET_INVENTORY_VALUE: 'reports:get-inventory-value',
  REPORTS_GET_PROFIT_ANALYTICS: 'reports:get-profit-analytics',
  REPORTS_EXPORT_CSV: 'reports:export-csv',

  // Dashboard
  DASHBOARD_GET_TODAY_STATS: 'dashboard:get-today-stats',
  DASHBOARD_GET_WEEK_STATS: 'dashboard:get-week-stats',
  DASHBOARD_GET_MONTH_STATS: 'dashboard:get-month-stats',
  DASHBOARD_GET_CHART_DAYS: 'dashboard:get-chart-days',
  DASHBOARD_GET_ALERTS: 'dashboard:get-alerts',

  // Settings & Maintenance
  SETTINGS_CHANGE_PASSWORD: 'settings:change-password',
  SETTINGS_BACKUP_DB: 'settings:backup-db',
  SETTINGS_VACUUM_DB: 'settings:vacuum-db',
  SETTINGS_GET_DB_INFO: 'settings:get-db-info',
  DB_EXPORT: 'db:export',
  DB_IMPORT: 'db:import',
  DB_RELAUNCH: 'db:relaunch',

  // Auto-updater
  UPDATER_GET_INFO: 'updater:get-info',
  UPDATER_CHECK: 'updater:check',
  UPDATER_DOWNLOAD: 'updater:download',
  UPDATER_INSTALL: 'updater:install',
  UPDATER_STATUS: 'updater:status',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
