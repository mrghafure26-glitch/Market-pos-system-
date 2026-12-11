import { getDb } from './connection';
import { userRepository } from '../repositories';
import crypto from 'crypto';

/** Create the schema before any renderer request can use the database. */
export function initializeDatabase(): void {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'cashier',
      full_name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, barcode TEXT UNIQUE,
      price REAL NOT NULL DEFAULT 0, quantity INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, total REAL NOT NULL,
      user_id INTEGER, payment_method TEXT NOT NULL DEFAULT 'cash', status TEXT DEFAULT 'completed',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL, product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price REAL NOT NULL,
      total_price REAL NOT NULL, FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT DEFAULT '',
      address TEXT DEFAULT '', debt REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT DEFAULT '',
      address TEXT DEFAULT '', products TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL, sale_item_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL, product_name TEXT NOT NULL, quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL, total_refund REAL NOT NULL, reason TEXT DEFAULT '', note TEXT DEFAULT '',
      return_date TEXT NOT NULL, returned_by INTEGER NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id), FOREIGN KEY (sale_item_id) REFERENCES sale_items(id),
      FOREIGN KEY (product_id) REFERENCES products(id), FOREIGN KEY (returned_by) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS debt_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL, amount REAL NOT NULL,
      date TEXT NOT NULL, note TEXT DEFAULT '', user_id INTEGER,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
  if (userRepository.countUsers() === 0) {
    userRepository.createDefaultAdmin(crypto.createHash('sha256').update('admin123', 'utf8').digest('hex'));
  }
}
