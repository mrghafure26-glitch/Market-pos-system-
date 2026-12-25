import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import fs from 'fs';
import path from 'path';
import { DatabaseManager } from '../database/connection';
import { createPreUpdateBackup } from '../database/backup-restore';
import { IPC_CHANNELS } from '../shared/ipc-channels';
import type { UpdaterStatusPayload } from '../shared/api';

let handlersRegistered = false;
let updateDownloaded = false;
let currentState: UpdaterStatusPayload | null = null;

function getBuildInstallMode() {
  const isPackaged = app.isPackaged;
  const isPortable = Boolean(
    process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE
  );
  const hasUpdateConfig = fs.existsSync(path.join(process.resourcesPath, 'app-update.yml'));
  const isNsisInstalled = isPackaged && !isPortable && hasUpdateConfig;
  return {
    isPackaged,
    isPortable,
    isNsisInstalled,
    canAutoUpdate: isNsisInstalled,
  };
}

function getBasePayload(): UpdaterStatusPayload {
  const mode = getBuildInstallMode();
  return {
    status: mode.canAutoUpdate ? 'idle' : 'unsupported',
    currentVersion: app.getVersion(),
    ...mode,
    message: mode.canAutoUpdate
      ? undefined
      : mode.isPortable
        ? 'وەشانی Portable نوێکردنەوەی خۆکار پشتگیری ناکات. تکایە وەشانی نوێ لە GitHub Releases دابگرە یان دامەزرێنەری Setup.exe بەکاربهێنە.'
        : 'نوێکردنەوەی خۆکار تەنها لە وەشانی دامەزراو (NSIS Setup.exe) کار دەکات.',
  };
}

function formatKurdishUpdaterError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (lower.includes('enotfound') || lower.includes('network') || lower.includes('err_internet') || lower.includes('timed out')) {
    return 'پەیوەندی بە ئینتەرنێت نییە یان سێرڤەری نوێکردنەوە بەردەست نییە.';
  }
  if (lower.includes('404') || lower.includes('no published versions')) {
    return 'هیچ وەشانێکی بڵاوکراوە لە GitHub Releases نەدۆزرایەوە.';
  }
  return raw ? `هەڵە لە نوێکردنەوە: ${raw}` : 'هەڵەیەک ڕوویدا لە کاتی پشکنین یان داگرتنی نوێکردنەوە.';
}

export function registerUpdaterHandlers(getMainWindow: () => BrowserWindow | null): void {
  if (handlersRegistered) return;
  handlersRegistered = true;

  currentState = getBasePayload();

  const emitStatus = (patch: Partial<UpdaterStatusPayload>) => {
    const mode = getBuildInstallMode();
    currentState = {
      ...(currentState ?? getBasePayload()),
      currentVersion: app.getVersion(),
      ...mode,
      ...patch,
    };

    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.UPDATER_STATUS, currentState);
    }
  };

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on('checking-for-update', () => {
    emitStatus({
      status: 'checking',
      message: 'خەریکی پشکنینە بۆ وەشانی نوێ...',
      progress: undefined,
    });
  });

  autoUpdater.on('update-available', (info) => {
    updateDownloaded = false;
    emitStatus({
      status: 'available',
      availableVersion: info.version,
      message: `وەشانی نوێ بەردەستە: v${info.version}`,
      progress: undefined,
    });
  });

  autoUpdater.on('update-not-available', () => {
    updateDownloaded = false;
    emitStatus({
      status: 'not-available',
      availableVersion: undefined,
      message: `سیستەم لە دوایین وەشاندایە (v${app.getVersion()}).`,
      progress: undefined,
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    emitStatus({
      status: 'downloading',
      progress: Math.max(0, Math.min(100, Math.round(progressObj.percent))),
      transferredBytes: progressObj.transferred,
      totalBytes: progressObj.total,
      bytesPerSecond: progressObj.bytesPerSecond,
      message: `خەریکی داگرتنی نوێکردنەوەیە... ${Math.round(progressObj.percent)}%`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    updateDownloaded = true;
    emitStatus({
      status: 'downloaded',
      availableVersion: info.version,
      progress: 100,
      message: `وەشانی v${info.version} داگیرا و ئامادەیە بۆ دامەزراندن.`,
    });
  });

  autoUpdater.on('error', (err) => {
    const msg = formatKurdishUpdaterError(err);
    console.error('[Updater]', err);
    emitStatus({
      status: 'error',
      message: msg,
    });
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_GET_INFO, async () => {
    const mode = getBuildInstallMode();
    if (!currentState) {
      currentState = getBasePayload();
    }
    return {
      ...currentState,
      currentVersion: app.getVersion(),
      ...mode,
    };
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_CHECK, async () => {
    const mode = getBuildInstallMode();
    if (!mode.canAutoUpdate) {
      const payload = getBasePayload();
      emitStatus(payload);
      return { success: false, unsupported: true, error: payload.message };
    }

    try {
      await autoUpdater.checkForUpdates();
      return { success: true };
    } catch (err) {
      const error = formatKurdishUpdaterError(err);
      emitStatus({ status: 'error', message: error });
      return { success: false, error };
    }
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_DOWNLOAD, async () => {
    const mode = getBuildInstallMode();
    if (!mode.canAutoUpdate) {
      const payload = getBasePayload();
      emitStatus(payload);
      return { success: false, error: payload.message };
    }

    try {
      emitStatus({
        status: 'downloading',
        progress: 0,
        message: 'دەستکرا بە داگرتنی نوێکردنەوە...',
      });
      await autoUpdater.downloadUpdate();
      return { success: true };
    } catch (err) {
      const error = formatKurdishUpdaterError(err);
      emitStatus({ status: 'error', message: error });
      return { success: false, error };
    }
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_INSTALL, async () => {
    const mode = getBuildInstallMode();
    if (!mode.canAutoUpdate) {
      return {
        success: false,
        error: 'دامەزراندنی خۆکار تەنها لە وەشانی دامەزراوی NSIS بەردەستە.',
      };
    }

    if (!updateDownloaded) {
      return {
        success: false,
        error: 'تکایە سەرەتا نوێکردنەوەکە بە تەواوی دابگرە.',
      };
    }

    const backupDir = path.join(app.getPath('userData'), 'backups');
    const backupRes = await createPreUpdateBackup(backupDir, app.getVersion(), 5);
    if (!backupRes.success) {
      const errMsg = backupRes.error || 'نەتوانرا باکئەپی پێش نوێکردنەوە دروست بکرێت.';
      emitStatus({ status: 'error', message: errMsg });
      return { success: false, error: errMsg };
    }

    emitStatus({
      status: 'downloaded',
      backupPath: backupRes.path,
      message: 'باکئەپی سەلامەتی دروستکرا. بەرنامەکە دووبارە دەکرێتەوە بۆ دامەزراندن...',
    });

    // Cleanly close SQLite before NSIS replaces app binaries
    DatabaseManager.close();

    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });

    return { success: true, backupPath: backupRes.path };
  });
}
