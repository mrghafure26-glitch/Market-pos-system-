import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

function ensureSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id        INTEGER PRIMARY KEY,
      username  TEXT UNIQUE,
      password  TEXT,
      role      TEXT,
      full_name TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id       INTEGER PRIMARY KEY,
      name     TEXT,
      barcode  TEXT UNIQUE,
      price    REAL,
      quantity INTEGER,
      category TEXT
    );

    CREATE TABLE IF NOT EXISTS sales (
      id             INTEGER PRIMARY KEY,
      date           TEXT,
      total          REAL,
      user_id        INTEGER,
      payment_method TEXT,
      status         TEXT DEFAULT 'completed'
    );

    CREATE TABLE IF NOT EXISTS customers (
      id      INTEGER PRIMARY KEY,
      name    TEXT,
      phone   TEXT,
      address TEXT,
      debt    REAL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id       INTEGER PRIMARY KEY,
      name     TEXT,
      phone    TEXT,
      address  TEXT,
      products TEXT
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id           INTEGER PRIMARY KEY,
      sale_id      INTEGER NOT NULL,
      product_id   INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity     INTEGER NOT NULL,
      unit_price   REAL NOT NULL,
      total_price  REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS refunds (
      id          INTEGER PRIMARY KEY,
      sale_id     INTEGER NOT NULL,
      refund_date TEXT NOT NULL,
      reason      TEXT,
      refunded_by INTEGER NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (refunded_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS debt_transactions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      amount      REAL NOT NULL,
      date        TEXT NOT NULL,
      note        TEXT,
      user_id     INTEGER,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS returns (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id       INTEGER NOT NULL,
      sale_item_id  INTEGER NOT NULL,
      product_id    INTEGER NOT NULL,
      product_name  TEXT NOT NULL,
      quantity      INTEGER NOT NULL,
      unit_price    REAL NOT NULL,
      total_refund  REAL NOT NULL,
      reason        TEXT,
      note          TEXT,
      return_date   TEXT NOT NULL,
      returned_by   INTEGER NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (sale_item_id) REFERENCES sale_items(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (returned_by) REFERENCES users(id)
    );
  `);

  // Safe incremental column migrations (preserves all existing data)
  ensureColumnExists(db, 'products', 'cost_price', 'REAL NOT NULL DEFAULT 0');
  ensureColumnExists(db, 'sale_items', 'cost_price', 'REAL NOT NULL DEFAULT 0');
}

function ensureColumnExists(
  db: Database.Database,
  tableName: string,
  columnName: string,
  columnDefinition: string
): void {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  const hasColumn = columns.some((c) => c.name === columnName);
  if (!hasColumn) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition};`);
    console.info(`[DB Migration] Added column "${columnName}" to "${tableName}".`);
  }
}

export class DatabaseManager {
  private static instance: Database.Database | null = null;
  private static dbPath: string = path.resolve(process.cwd(), 'pos_database.db');

  public static setCustomPath(customPath: string): void {
    if (this.instance) {
      this.close();
    }
    this.dbPath = customPath;
  }

  public static getDatabasePath(): string {
    return this.dbPath;
  }

  public static getInstance(): Database.Database {
    if (!this.instance) {
      const existedBeforeOpen = fs.existsSync(this.dbPath);
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
      console.info(`[DB] Opening SQLite database at "${this.dbPath}" (existingFile: ${existedBeforeOpen})`);

      this.instance = new Database(this.dbPath);
      // Enforce foreign key constraints matching Python SQLite setup
      this.instance.pragma('foreign_keys = ON');
      // Performance optimization for desktop POS
      this.instance.pragma('journal_mode = WAL');
      // Ensure all required tables exist on fresh DBs without touching existing data
      ensureSchema(this.instance);
    }
    return this.instance;
  }

  public static close(): void {
    if (this.instance) {
      try {
        this.instance.close();
      } catch (err) {
        console.error('[DatabaseManager] Error closing connection:', err);
      } finally {
        this.instance = null;
      }
    }
  }
}

export const getDb = () => DatabaseManager.getInstance();
