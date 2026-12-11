import Database from 'better-sqlite3';
import path from 'path';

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
      this.instance = new Database(this.dbPath);
      // Enforce foreign key constraints matching Python SQLite setup
      this.instance.pragma('foreign_keys = ON');
      // Performance optimization for desktop POS
      this.instance.pragma('journal_mode = WAL');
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
