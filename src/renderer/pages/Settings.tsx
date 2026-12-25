import React, { useEffect, useState } from 'react';
import {
  NeoCard,
  NeoButton,
  NeoInput,
  NeoSelect,
  PageHeader,
} from '../components';
import type { ElectronPrinterInfo, UpdaterStatusPayload } from '../../shared/api';

export const Settings: React.FC = () => {
  // Password form
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  // DB info
  const [dbInfo, setDbInfo] = useState<{ size_mb: number; file_path: string; backup_count: number }>({
    size_mb: 0,
    file_path: '',
    backup_count: 0,
  });
  const [backupMsg, setBackupMsg] = useState('');
  const [vacuumMsg, setVacuumMsg] = useState('');
  const [transferStatus, setTransferStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [lastBackupInfo, setLastBackupInfo] = useState<{
    path: string;
    time: string;
  } | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isVacuuming, setIsVacuuming] = useState(false);
  const [isExportingDb, setIsExportingDb] = useState(false);
  const [isImportingDb, setIsImportingDb] = useState(false);

  // Printer selection (persisted in localStorage, falls back to OS default if empty)
  const [printers, setPrinters] = useState<ElectronPrinterInfo[]>([]);
  const [printerName, setPrinterName] = useState<string>(() => {
    try {
      return localStorage.getItem('pos_printer_name') || '';
    } catch {
      return '';
    }
  });
  const [printerStatus, setPrinterStatus] = useState('');
  const [isLoadingPrinters, setIsLoadingPrinters] = useState(false);

  // Auto-updater state (NSIS installed builds only)
  const [updaterState, setUpdaterState] = useState<UpdaterStatusPayload>({
    status: 'unsupported',
    currentVersion: '2.0.0',
    isPackaged: false,
    isPortable: false,
    isNsisInstalled: false,
    canAutoUpdate: false,
  });
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isDownloadingUpdate, setIsDownloadingUpdate] = useState(false);
  const [isInstallingUpdate, setIsInstallingUpdate] = useState(false);

  useEffect(() => {
    loadDbInfo();
    loadPrinters();

    const updater = window.electronUpdater;
    if (!updater) return;

    updater
      .getInfo()
      .then((info) => {
        if (info) setUpdaterState(info);
      })
      .catch((err) => console.error('Failed to get updater info:', err));

    const unsubscribe = updater.onStatus((payload) => {
      setUpdaterState(payload);
      if (payload.status !== 'checking') setIsCheckingUpdate(false);
      if (payload.status !== 'downloading') setIsDownloadingUpdate(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleCheckForUpdates = async () => {
    const updater = window.electronUpdater;
    if (!updater) return;
    try {
      setIsCheckingUpdate(true);
      await updater.checkForUpdates();
    } catch (err: any) {
      setUpdaterState((prev) => ({
        ...prev,
        status: 'error',
        message: err?.message || 'نەتوانرا پشکنین بۆ نوێکردنەوە بکرێت.',
      }));
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleDownloadUpdate = async () => {
    const updater = window.electronUpdater;
    if (!updater) return;
    try {
      setIsDownloadingUpdate(true);
      await updater.downloadUpdate();
    } catch (err: any) {
      setUpdaterState((prev) => ({
        ...prev,
        status: 'error',
        message: err?.message || 'نەتوانرا نوێکردنەوەکە دابگیرێت.',
      }));
      setIsDownloadingUpdate(false);
    }
  };

  const handleInstallUpdate = async () => {
    const updater = window.electronUpdater;
    if (!updater || !updaterState.canAutoUpdate) return;
    try {
      setIsInstallingUpdate(true);
      const res = await updater.installUpdate();
      if (!res.success) {
        setUpdaterState((prev) => ({
          ...prev,
          status: 'error',
          message: res.error || 'نەتوانرا نوێکردنەوەکە دابمەزرێندرێت.',
        }));
        setIsInstallingUpdate(false);
      }
    } catch (err: any) {
      setUpdaterState((prev) => ({
        ...prev,
        status: 'error',
        message: err?.message || 'هەڵەیەک ڕوویدا لە کاتی دامەزراندن.',
      }));
      setIsInstallingUpdate(false);
    }
  };

  const loadPrinters = async () => {
    if (!window.electronPrint?.getPrinters) return;
    try {
      setIsLoadingPrinters(true);
      const list = await window.electronPrint.getPrinters();
      setPrinters(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPrinters(false);
    }
  };

  const handlePrinterChange = (value: string) => {
    setPrinterName(value);
    try {
      if (value) {
        localStorage.setItem('pos_printer_name', value);
      } else {
        localStorage.removeItem('pos_printer_name');
      }
      setPrinterStatus(
        value
          ? `چاپکەری "${value}" پاشەکەوت کرا بۆ چاپکردنی خۆکار.`
          : 'چاپکەری بنەڕەتی سیستەم (OS Default) هەڵبژێردرا.'
      );
    } catch (err: any) {
      setPrinterStatus(`نەتوانرا ڕێکخستنی چاپکەر پاشەکەوت بکرێت: ${err?.message || ''}`);
    }
  };

  const loadDbInfo = async () => {
    try {
      const info = await window.posApi.getDatabaseInfo();
      setDbInfo(info || { size_mb: 0, file_path: '', backup_count: 0 });
    } catch (err) {
      console.error(err);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setPasswordError('هەڵە: هەموو خانەکان پڕ بکەوە');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('هەڵە: وشەی نهێنی دەبێت لانیکەم ٦ پیت بێت');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('هەڵە: وشەی نهێنی نوێ و دووبارەکردنەوە یەکناگرنەوە');
      return;
    }

    try {
      setIsChangingPass(true);
      const res = await window.posApi.changePassword({
        user_id: 1, // Admin
        old_password: oldPassword,
        new_password: newPassword,
      });

      if (res.success) {
        setPasswordSuccess('وشەی نهێنی بە سەرکەوتوویی گۆڕدرا');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(res.error || 'نەتوانرا وشەی نهێنی بگۆڕدرێت');
      }
    } catch (err: any) {
      setPasswordError(err.message || 'هەڵەیەک ڕوویدا');
    } finally {
      setIsChangingPass(false);
    }
  };

  const handleBackupNow = async () => {
    setBackupMsg('');
    try {
      setIsBackingUp(true);
      const res = await window.posApi.backupDatabase();
      if (res.success) {
        setBackupMsg(`کۆپییەکی یەدەگ (Backup) بە سەرکەوتوویی دروستکرا:\n${res.path}`);
        await loadDbInfo();
      } else {
        setBackupMsg(`هەڵە: ${res.error}`);
      }
    } catch (err: any) {
      setBackupMsg(`هەڵە: ${err.message}`);
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleVacuumNow = async () => {
    setVacuumMsg('');
    try {
      setIsVacuuming(true);
      const res = await window.posApi.vacuumDatabase();
      if (res.success) {
        setVacuumMsg('بنکەی دراوە بە سەرکەوتوویی خاوێنکرایەوە و ڕێکخرایەوە (VACUUM)');
        await loadDbInfo();
      } else {
        setVacuumMsg(`هەڵە: ${res.error}`);
      }
    } catch (err: any) {
      setVacuumMsg(`هەڵە: ${err.message}`);
    } finally {
      setIsVacuuming(false);
    }
  };

  const handleExportDatabase = async () => {
    setTransferStatus(null);
    try {
      setIsExportingDb(true);
      const res = await window.posApi.exportDatabase();
      if (res.canceled) return;
      if (res.success && res.path) {
        const formattedTime = new Date(res.timestamp || Date.now()).toLocaleString();
        setLastBackupInfo({ path: res.path, time: formattedTime });
        setTransferStatus({
          type: 'success',
          message: `بنکەی دراوە بە سەرکەوتوویی هەناردە کرا:\n${res.path}`,
        });
        await loadDbInfo();
      } else {
        setTransferStatus({
          type: 'error',
          message: res.error || 'هەڵە لە هەناردەکردنی بنکەی دراوە',
        });
      }
    } catch (err: any) {
      setTransferStatus({
        type: 'error',
        message: err?.message || 'هەڵەیەک ڕوویدا لە کاتی هەناردەکردن',
      });
    } finally {
      setIsExportingDb(false);
    }
  };

  const handleImportDatabase = async () => {
    setTransferStatus(null);
    const confirmed = window.confirm(
      'ئاگاداری: هاوردەکردنی بنکەی دراوە تەواوی داتای ئێستای ناو سیستەم دەگۆڕێت بە فایلە هەڵبژێردراوەکە.\n\nکۆپییەکی سەلامەتی پێشوەختە بە شێوەی خۆکار دروست دەکرێت. ئایا دڵنیایت لە بەردەوامبوون؟'
    );
    if (!confirmed) return;

    try {
      setIsImportingDb(true);
      const res = await window.posApi.importDatabase();
      if (res.canceled) return;
      if (res.success) {
        const formattedTime = new Date(res.timestamp || Date.now()).toLocaleString();
        if (res.safetyBackupPath) {
          setLastBackupInfo({ path: res.safetyBackupPath, time: formattedTime });
        }
        setTransferStatus({
          type: 'success',
          message:
            'بنکەی دراوە بە سەرکەوتوویی هاوردە کرا! پێویستە بەرنامەکە دووبارە بکرێتەوە بۆ جێبەجێکردنی داتای نوێ.',
        });
        await loadDbInfo();

        if (
          window.confirm(
            'بنکەی دراوە بە سەرکەوتوویی نوێکرایەوە. ئایا دەتەوێت ئێستا بەرنامەکە دووبارە دەستپێبکەیتەوە (Restart)؟'
          )
        ) {
          await window.posApi.relaunchApp();
        }
      } else {
        setTransferStatus({
          type: 'error',
          message: res.error || 'هەڵە لە هاوردەکردنی بنکەی دراوە',
        });
      }
    } catch (err: any) {
      setTransferStatus({
        type: 'error',
        message: err?.message || 'هەڵەیەک ڕوویدا لە کاتی هاوردەکردن',
      });
    } finally {
      setIsImportingDb(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <PageHeader
        title="ڕێکخستنەکانی سیستەم (Settings)"
        subtitle="ئاسایش، بەڕێوەبردنی بنکەی دراوەی SQLite و پاراستنی زانیارییەکان"
        icon="⚙️"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Change Password Card */}
        <NeoCard className="p-5 space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-border">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
              🔒
            </span>
            <h3 className="font-black text-base text-text">گۆڕینی وشەی نهێنی ئەدمین</h3>
          </div>

          {passwordError && (
            <div className="p-3 bg-danger-soft text-danger font-bold text-xs rounded-xl neo-inset-sm border border-danger">
              {passwordError}
            </div>
          )}

          {passwordSuccess && (
            <div className="p-3 bg-success-soft text-success font-bold text-xs rounded-xl neo-inset-sm border border-success">
              {passwordSuccess}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
            <NeoInput
              label="وشەی نهێنی ئێستا *"
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />

            <NeoInput
              label="وشەی نهێنی نوێ (لانیکەم ٦ پیت) *"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <NeoInput
              label="دووبارەکردنەوەی وشەی نهێنی نوێ *"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className="pt-2">
              <NeoButton
                type="submit"
                variant="primary"
                loading={isChangingPass}
                className="w-full py-2.5 text-xs font-black"
              >
                نوێکردنەوەی وشەی نهێنی
              </NeoButton>
            </div>
          </form>
        </NeoCard>

        {/* Database & Backup Management */}
        <NeoCard className="p-5 space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-border">
              <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
                💾
              </span>
              <h3 className="font-black text-base text-text">زانیاریی بنکەی دراوە (Database)</h3>
            </div>

            <div className="p-3.5 rounded-2xl neo-card-inset space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-secondary font-semibold">جۆری بنکەی دراوە:</span>
                <span className="font-bold text-text neo-inset-sm px-2 py-0.5 rounded-md">
                  SQLite 3 (WAL mode)
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-secondary font-semibold">قەبارەی فایل:</span>
                <span className="font-black text-primary neo-inset-sm px-2 py-0.5 rounded-md">
                  {dbInfo.size_mb} MB
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-secondary font-semibold">ژمارەی باکئەپەکان:</span>
                <span className="font-bold text-text neo-inset-sm px-2 py-0.5 rounded-md">
                  {dbInfo.backup_count} دانە
                </span>
              </div>
              <div className="pt-2 border-t border-border">
                <div className="text-secondary text-[11px] truncate" title={dbInfo.file_path}>
                  شوێن: {dbInfo.file_path}
                </div>
              </div>
            </div>

            {backupMsg && (
              <div className="p-3 bg-surface text-primary font-bold text-xs rounded-xl neo-inset-sm border border-primary whitespace-pre-wrap">
                {backupMsg}
              </div>
            )}

            {vacuumMsg && (
              <div className="p-3 bg-success-soft text-success font-bold text-xs rounded-xl neo-inset-sm border border-success">
                {vacuumMsg}
              </div>
            )}

            {transferStatus && (
              <div
                className={`p-3 font-bold text-xs rounded-xl neo-inset-sm border whitespace-pre-wrap ${
                  transferStatus.type === 'success'
                    ? 'bg-success-soft text-success border-success'
                    : 'bg-danger-soft text-danger border-danger'
                }`}
              >
                {transferStatus.message}
              </div>
            )}

            {lastBackupInfo && (
              <div className="p-3 rounded-xl neo-card-inset text-[11px] space-y-1">
                <div className="font-bold text-text">دوایین کۆپی یەدەگ / هەناردە:</div>
                <div className="text-secondary truncate" title={lastBackupInfo.path}>
                  شوێن: {lastBackupInfo.path}
                </div>
                <div className="text-secondary tabular-nums">کات: {lastBackupInfo.time}</div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <NeoButton
                variant="primary"
                onClick={handleExportDatabase}
                loading={isExportingDb}
                className="w-full py-2.5 text-xs font-bold"
                icon="📤"
              >
                هەناردەکردنی DB (Export)
              </NeoButton>

              <NeoButton
                variant="secondary"
                onClick={handleImportDatabase}
                loading={isImportingDb}
                className="w-full py-2.5 text-xs font-bold"
                icon="📥"
              >
                هاوردەکردنی DB (Import)
              </NeoButton>
            </div>

            <NeoButton
              variant="secondary"
              onClick={handleBackupNow}
              loading={isBackingUp}
              className="w-full py-2.5 text-xs font-bold"
              icon="💾"
            >
              دروستکردنی کۆپی یەدەگ (Backup) ئێستا
            </NeoButton>

            <NeoButton
              variant="secondary"
              onClick={handleVacuumNow}
              loading={isVacuuming}
              className="w-full py-2.5 text-xs font-bold"
              icon="🧹"
            >
              خاوێنکردنەوە و کەمکردنەوەی قەبارە (VACUUM)
            </NeoButton>
          </div>
        </NeoCard>
      </div>

      {/* Silent Receipt Printer Configuration */}
      <NeoCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-border flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
              🖨️
            </span>
            <div>
              <h3 className="font-black text-base text-text">چاپکەری وەسڵ (Silent Receipt Printer)</h3>
              <p className="text-xs text-secondary font-medium">
                چاپکردنی خۆکار بەبێ کردنەوەی پەنجەرەی چاپکردنی ویندۆز
              </p>
            </div>
          </div>
          <NeoButton
            variant="secondary"
            size="sm"
            onClick={loadPrinters}
            loading={isLoadingPrinters}
            icon="🔄"
          >
            نوێکردنەوەی لیست
          </NeoButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <NeoSelect
            label="هەڵبژاردنی چاپکەر (Printer)"
            value={printerName}
            onChange={(e) => handlePrinterChange(e.target.value)}
            options={[
              { value: '', label: 'چاپکەری بنەڕەتی سیستەم (OS Default)' },
              ...printers.map((p) => ({
                value: p.name,
                label: p.isDefault ? `${p.displayName} (بنەڕەت)` : p.displayName,
              })),
            ]}
          />
          <div className="p-3 rounded-xl neo-card-inset text-xs text-secondary font-medium">
            {printerName
              ? `چاپکەری دیاریکراو: ${printerName}`
              : 'ئەگەر چاپکەرێکی دیاریکراو هەڵنەبژێردرێت، سیستەم چاپکەری بنەڕەتی ویندۆز بەکاردەهێنێت.'}
          </div>
        </div>

        {printerStatus && (
          <div className="p-3 bg-success-soft text-success font-bold text-xs rounded-xl neo-inset-sm border border-success">
            {printerStatus}
          </div>
        )}
      </NeoCard>

      {/* Software Updates Card (Auto-Updater for NSIS Installed Builds) */}
      <NeoCard className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-2 border-b border-border flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
              🚀
            </span>
            <div>
              <h3 className="font-black text-base text-text">نوێکردنەوەی سیستەم (System Updates)</h3>
              <p className="text-xs text-secondary font-medium">
                پشکنین و دامەزراندنی نوێکردنەوەی فەرمی لە GitHub Releases
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-primary text-white text-xs font-black tabular-nums" dir="ltr">
              v{updaterState.currentVersion}
            </span>
            <span className="px-2.5 py-1 rounded-lg neo-inset-sm text-secondary text-[11px] font-bold">
              {updaterState.isNsisInstalled
                ? 'NSIS Installed'
                : updaterState.isPortable
                  ? 'Portable'
                  : 'Dev Mode'}
            </span>
          </div>
        </div>

        {/* Status Message */}
        {updaterState.message && (
          <div
            className={`p-3 font-bold text-xs rounded-xl neo-inset-sm border whitespace-pre-wrap ${
              updaterState.status === 'error'
                ? 'bg-danger-soft text-danger border-danger'
                : updaterState.status === 'available' || updaterState.status === 'downloaded' || updaterState.status === 'not-available'
                  ? 'bg-success-soft text-success border-success'
                  : 'bg-surface text-secondary border-border'
            }`}
          >
            {updaterState.message}
          </div>
        )}

        {/* Download Progress Bar */}
        {(updaterState.status === 'downloading' || updaterState.status === 'downloaded') && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="text-secondary">پێشکەوتنی داگرتن</span>
              <span className="text-text" dir="ltr">
                {updaterState.progress ?? 0}%
                {updaterState.totalBytes
                  ? ` (${((updaterState.transferredBytes || 0) / (1024 * 1024)).toFixed(1)} / ${(updaterState.totalBytes / (1024 * 1024)).toFixed(1)} MB)`
                  : ''}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden border border-border bg-surface-hover">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${Math.max(0, Math.min(100, updaterState.progress ?? 0))}%` }}
              />
            </div>
          </div>
        )}

        {/* Update Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap pt-1">
          <NeoButton
            variant="secondary"
            onClick={handleCheckForUpdates}
            loading={isCheckingUpdate || updaterState.status === 'checking'}
            disabled={isDownloadingUpdate || isInstallingUpdate || !updaterState.canAutoUpdate}
            icon="🔍"
          >
            پشکنین بۆ نوێکردنەوە
          </NeoButton>

          {updaterState.status === 'available' && (
            <NeoButton
              variant="primary"
              onClick={handleDownloadUpdate}
              loading={isDownloadingUpdate}
              disabled={!updaterState.canAutoUpdate}
              icon="⬇️"
            >
              داگرتنی نوێکردنەوە {updaterState.availableVersion ? `(v${updaterState.availableVersion})` : ''}
            </NeoButton>
          )}

          {updaterState.status === 'downloaded' && (
            <NeoButton
              variant="primary"
              onClick={handleInstallUpdate}
              loading={isInstallingUpdate}
              disabled={!updaterState.canAutoUpdate}
              icon="♻️"
            >
              دووبارە دەستپێکردنەوە و دامەزراندن
            </NeoButton>
          )}
        </div>

        <p className="text-[11px] font-medium text-secondary">
          پێش دامەزراندنی هەر نوێکردنەوەیەک، کۆپییەکی سەلامەتی بنکەی دراوە (SQLite) بە شێوەی خۆکار لە
          <span className="font-mono font-bold text-text" dir="ltr"> userData/backups/ </span>
          دروست دەکرێت و دوایین ٥ کۆپی هەڵدەگیرێن.
        </p>
      </NeoCard>
    </div>
  );
};

export default Settings;
