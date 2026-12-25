import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { DatabaseManager } from './connection';

const SQLITE_MAGIC_HEADER = 'SQLite format 3\0';
const REQUIRED_TABLES = [
  'users',
  'products',
  'sales',
  'customers',
  'suppliers',
  'sale_items',
  'returns',
];

function formatTimestamp(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function removeWalSidecars(dbPath: string): void {
  for (const suffix of ['-wal', '-shm']) {
    const sidecar = `${dbPath}${suffix}`;
    if (fs.existsSync(sidecar)) {
      fs.unlinkSync(sidecar);
    }
  }
}

export function validateSqliteBackupFile(candidatePath: string): { valid: boolean; error?: string } {
  if (!fs.existsSync(candidatePath)) {
    return { valid: false, error: 'فایلی هەڵبژێردراو بوونی نییە.' };
  }

  const stats = fs.statSync(candidatePath);
  if (!stats.isFile() || stats.size < 100) {
    return { valid: false, error: 'فایلەکە بنکەی دراوەی SQLiteی دروست نییە.' };
  }

  // 1. Check 16-byte SQLite magic header
  const headerBuffer = Buffer.alloc(16);
  const fd = fs.openSync(candidatePath, 'r');
  try {
    fs.readSync(fd, headerBuffer, 0, 16, 0);
  } finally {
    fs.closeSync(fd);
  }

  if (headerBuffer.toString('utf8', 0, 16) !== SQLITE_MAGIC_HEADER) {
    return { valid: false, error: 'فایلەکە فۆرماتی فەرمی SQLite 3 نییە.' };
  }

  // 2. Open read-only and run integrity_check + required tables check
  let probeDb: Database.Database | null = null;
  try {
    probeDb = new Database(candidatePath, { readonly: true, fileMustExist: true });
    const integrity = probeDb.pragma('integrity_check', { simple: true }) as string;
    if (integrity !== 'ok') {
      return { valid: false, error: `پشکنینی تەندروستیی فایل سەرکەوتوو نەبوو (${integrity}).` };
    }

    const existingTables = probeDb
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as Array<{ name: string }>;
    const tableSet = new Set(existingTables.map((t) => t.name));
    const missing = REQUIRED_TABLES.filter((t) => !tableSet.has(t));
    if (missing.length > 0) {
      return {
        valid: false,
        error: `ئەم فایلە خشتەکانی سیستەمی کاشێری تێدا نییە (${missing.join(', ')}).`,
      };
    }

    return { valid: true };
  } catch (err: any) {
    return { valid: false, error: `نەتوانرا فایلەکە بخوێندرێتەوە: ${err?.message || err}` };
  } finally {
    if (probeDb) {
      try {
        probeDb.close();
      } catch {
        // Ignore close errors on readonly probe
      }
    }
  }
}

export function exportDatabaseToFile(targetPath: string): {
  success: boolean;
  path?: string;
  timestamp?: string;
  error?: string;
} {
  const liveDbPath = DatabaseManager.getDatabasePath();

  try {
    // Ensure all WAL frames are flushed into the main .db file before closing
    const db = DatabaseManager.getInstance();
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch (err: any) {
    return { success: false, error: `هەڵە لە کاتی ئامادەکردنی بنکەی دراوە: ${err?.message || err}` };
  }

  DatabaseManager.close();

  try {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.copyFileSync(liveDbPath, targetPath);
    return {
      success: true,
      path: targetPath,
      timestamp: new Date().toISOString(),
    };
  } catch (err: any) {
    return { success: false, error: `نەتوانرا فایلەکە هەناردە بکرێت: ${err?.message || err}` };
  } finally {
    // Always reopen the live database connection
    DatabaseManager.getInstance();
  }
}

export function importDatabaseFromFile(
  sourcePath: string,
  safetyBackupDir: string
): {
  success: boolean;
  path?: string;
  safetyBackupPath?: string;
  timestamp?: string;
  error?: string;
} {
  // 1. Validate candidate file BEFORE touching the live database
  const validation = validateSqliteBackupFile(sourcePath);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const liveDbPath = DatabaseManager.getDatabasePath();
  let safetyBackupPath: string | undefined;

  try {
    const db = DatabaseManager.getInstance();
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch {
    // Proceed to close cleanly even if checkpoint throws
  }

  DatabaseManager.close();

  try {
    // 2. Create pre-import safety backup
    if (fs.existsSync(liveDbPath)) {
      fs.mkdirSync(safetyBackupDir, { recursive: true });
      safetyBackupPath = path.join(
        safetyBackupDir,
        `pre_import_${formatTimestamp()}.db`
      );
      fs.copyFileSync(liveDbPath, safetyBackupPath);
    }

    // 3. Remove stale WAL/SHM sidecars and replace DB atomically via temp file
    removeWalSidecars(liveDbPath);
    fs.mkdirSync(path.dirname(liveDbPath), { recursive: true });
    const tempTarget = `${liveDbPath}.import_tmp`;
    fs.copyFileSync(sourcePath, tempTarget);
    fs.renameSync(tempTarget, liveDbPath);

    // 4. Reopen, run schema/migration checks, and verify integrity
    const reopened = DatabaseManager.getInstance();
    const integrity = reopened.pragma('integrity_check', { simple: true }) as string;
    if (integrity !== 'ok') {
      throw new Error(`Integrity check failed after import: ${integrity}`);
    }
    reopened.prepare('SELECT COUNT(*) as count FROM users').get();

    return {
      success: true,
      path: sourcePath,
      safetyBackupPath,
      timestamp: new Date().toISOString(),
    };
  } catch (err: any) {
    // Roll back to pre-import safety backup if anything failed
    DatabaseManager.close();
    if (safetyBackupPath && fs.existsSync(safetyBackupPath)) {
      try {
        removeWalSidecars(liveDbPath);
        fs.copyFileSync(safetyBackupPath, liveDbPath);
        DatabaseManager.getInstance();
      } catch (rollbackErr) {
        console.error('[DB Import] Rollback failed:', rollbackErr);
      }
    } else {
      try {
        DatabaseManager.getInstance();
      } catch {
        // Ignore reopen error
      }
    }
    return {
      success: false,
      safetyBackupPath,
      error: `هاوردەکردن سەرکەوتوو نەبوو و گەڕێندرایەوە بۆ دۆخی پێشوو: ${err?.message || err}`,
    };
  }
}

export async function createPreUpdateBackup(
  backupDir: string,
  currentVersion: string,
  keepLast = 5
): Promise<{ success: boolean; path?: string; prunedCount?: number; error?: string }> {
  try {
    const liveDbPath = DatabaseManager.getDatabasePath();
    fs.mkdirSync(backupDir, { recursive: true });

    const safeVersion = currentVersion.replace(/[^a-zA-Z0-9._-]/g, '_');
    const targetPath = path.join(
      backupDir,
      `pre_update_v${safeVersion}_${formatTimestamp()}.db`
    );

    const db = DatabaseManager.getInstance();
    try {
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch {
      // Continue with online SQLite backup even if checkpoint is busy
    }

    if (typeof db.backup === 'function') {
      await db.backup(targetPath);
    } else if (fs.existsSync(liveDbPath)) {
      fs.copyFileSync(liveDbPath, targetPath);
    } else {
      return { success: false, error: 'فایلی بنکەی دراوە نەدۆزرایەوە بۆ دروستکردنی باکئەپ.' };
    }

    // Keep only the most recent `keepLast` pre_update_*.db backups
    const preUpdateFiles = fs
      .readdirSync(backupDir)
      .filter((f) => f.startsWith('pre_update_') && f.endsWith('.db'))
      .map((f) => {
        const fullPath = path.join(backupDir, f);
        return { fullPath, mtimeMs: fs.statSync(fullPath).mtimeMs, name: f };
      })
      .sort((a, b) => b.mtimeMs - a.mtimeMs || b.name.localeCompare(a.name));

    let prunedCount = 0;
    for (const stale of preUpdateFiles.slice(keepLast)) {
      try {
        fs.unlinkSync(stale.fullPath);
        prunedCount += 1;
      } catch (err) {
        console.warn('[DB Pre-Update Backup] Failed to prune old backup:', stale.fullPath, err);
      }
    }

    console.info(
      `[DB Pre-Update Backup] Created "${targetPath}" (retained last ${keepLast}, pruned ${prunedCount}).`
    );
    return { success: true, path: targetPath, prunedCount };
  } catch (err: any) {
    return {
      success: false,
      error: `نەتوانرا باکئەپی پێش نوێکردنەوە دروست بکرێت: ${err?.message || err}`,
    };
  }
}
