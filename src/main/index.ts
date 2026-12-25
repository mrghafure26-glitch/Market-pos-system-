import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import { DatabaseManager } from '../database/connection';
import { userRepository } from '../repositories';
import { authService } from '../services';
import { registerIpcHandlers } from './ipc';
import { registerUpdaterHandlers } from './updater';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    title: 'سیستەمی کاشێری | Market POS System',
    width: 1280,
    height: 800,
    minWidth: 420,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#F8FAFC',
    icon: path.join(__dirname, '../../build/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
    mainWindow?.webContents.focus();
  });

  mainWindow.on('focus', () => {
    mainWindow?.webContents.focus();
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error(`[Renderer] Failed to load (${errorCode}): ${errorDescription}`);
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const distIndex = path.join(__dirname, '../../dist/index.html');
    if (fs.existsSync(distIndex)) {
      mainWindow.loadFile(distIndex);
    } else {
      mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function initializeDatabaseAndSeed(): void {
  DatabaseManager.getInstance();
  const userCount = userRepository.countUsers();

  if (userCount === 0) {
    const defaultPasswordHash = authService.hashPassword('admin123');
    userRepository.createDefaultAdmin(defaultPasswordHash);
    console.info('[DB Seed] Users table was empty; seeded default "admin" account.');
  } else {
    console.info(`[DB Seed] Preserved existing user accounts (count: ${userCount}).`);
  }
}

app.whenReady().then(() => {
  // Use writable userData directory for SQLite database when packaged as .exe
  if (app.isPackaged) {
    const userDbPath = path.join(app.getPath('userData'), 'pos_database.db');
    DatabaseManager.setCustomPath(userDbPath);
  }

  // Ensure SQLite schema exists and seed default admin only if users table is empty
  initializeDatabaseAndSeed();

  // Register secure validated IPC handlers
  registerIpcHandlers();

  // Register auto-updater IPC handlers (NSIS installed builds only)
  registerUpdaterHandlers(() => mainWindow);

  // List installed OS printers for Settings printer selector
  ipcMain.handle('pos:get-printers', async () => {
    if (!mainWindow) return [];
    try {
      const printers = await mainWindow.webContents.getPrintersAsync();
      return printers.map((p) => ({
        name: p.name,
        displayName: p.displayName || p.name,
        isDefault: Boolean(p.isDefault),
      }));
    } catch (err) {
      console.error('[Print] Failed to list printers:', err);
      return [];
    }
  });

  // Silent thermal/POS printer helper (falls back to OS default printer if deviceName is omitted)
  ipcMain.handle('pos:print-silent', async (_event, options?: { silent?: boolean; deviceName?: string }) => {
    if (!mainWindow) {
      return { success: false, error: 'پەنجەرەی سەرەکی چالاک نییە.' };
    }
    const deviceName = options?.deviceName?.trim() || undefined;
    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      try {
        mainWindow!.webContents.print(
          {
            silent: options?.silent ?? true,
            deviceName,
            printBackground: true,
          },
          (success, failureReason) => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.focus();
              mainWindow.webContents.focus();
            }
            if (success) {
              resolve({ success: true });
            } else {
              resolve({
                success: false,
                error: failureReason || 'چاپکردن سەرکەوتوو نەبوو. دڵنیابە لەوەی چاپکەرەکە پەیوەستە.',
              });
            }
          }
        );
      } catch (err: any) {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.focus();
          mainWindow.webContents.focus();
        }
        resolve({
          success: false,
          error: err?.message || 'هەڵەیەک ڕوویدا لە کاتی ناردن بۆ چاپکەر.',
        });
      }
    });
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  // Cleanly close SQLite database connection on shutdown
  DatabaseManager.close();
});
