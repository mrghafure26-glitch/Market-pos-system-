import React, { useEffect, useState } from 'react';
import {
  NeoCard,
  NeoButton,
  NeoInput,
  PageHeader,
} from '../components';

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
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isVacuuming, setIsVacuuming] = useState(false);

  useEffect(() => {
    loadDbInfo();
  }, []);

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
          </div>

          <div className="space-y-2.5 pt-3 border-t border-border">
            <NeoButton
              variant="secondary"
              onClick={handleBackupNow}
              loading={isBackingUp}
              className="w-full py-2.5 text-xs font-bold"
              icon="📥"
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
    </div>
  );
};

export default Settings;
