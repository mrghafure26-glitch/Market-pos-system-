import React, { useState } from 'react';
import type { SafeUser } from '../../models';
import { NeoCard, NeoButton, NeoInput } from '../components';

interface LoginProps {
  onLoginSuccess: (user: SafeUser) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const u = username.trim();
    if (!u || !password) {
      setErrorMessage('تکایە ناوی بەکارهێنەر و وشەی نهێنی پڕ بکەرەوە!');
      return;
    }

    try {
      setIsLoading(true);
      const res = await window.posApi.login({
        username: u,
        password: password,
      });

      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setErrorMessage(res.error || 'ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە!');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'هەڵەیەک ڕوویدا! تکایە دووبارە هەوڵ بدە.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-screen bg-main flex flex-col items-center justify-center p-4 select-none"
      dir="rtl"
    >
      <div className="w-full max-w-md animate-fade-in">
        {/* Soft Neumorphic Login Card */}
        <NeoCard variant="raised-lg" className="p-8 sm:p-10 border border-[rgba(255,255,255,0.8)]">
          {/* Brand Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-3xl neo-raised flex items-center justify-center text-primary text-3xl mx-auto mb-4 border border-[rgba(255,255,255,0.9)]">
              🛒
            </div>
            <h1 className="text-2xl font-black text-text tracking-tight">
              سیستەمی کاشێری
            </h1>
            <p className="text-xs font-semibold text-secondary mt-1">
              سیستەمی فرۆشتن و بەڕێوەبردنی بازاڕ • POS v2.0
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-xl neo-inset-sm bg-danger-soft text-danger font-bold text-xs border border-danger flex items-center justify-between">
              <span>⚠️ {errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-danger hover:text-danger-hover font-bold text-sm"
              >
                ✕
              </button>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <NeoInput
              label="ناوی بەکارهێنەر *"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              icon="👤"
              autoFocus
              className="py-2.5 text-sm font-semibold"
            />

            <div className="space-y-1">
              <label className="block text-xs font-bold text-secondary">
                وشەی نهێنی *
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="neo-input pl-10 pr-4 py-2.5 text-sm font-semibold w-full"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 text-secondary hover:text-text text-sm select-none"
                  title={showPassword ? 'شاردنەوە' : 'پێشاندان'}
                >
                  {showPassword ? '👁️' : '🔒'}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <NeoButton
                type="submit"
                variant="primary"
                loading={isLoading}
                className="w-full py-3.5 text-sm font-black tracking-wide"
                icon="🚀"
              >
                چوونەژوورەوە
              </NeoButton>
            </div>
          </form>

          {/* Quick Credential Hint */}
          <div className="mt-6 p-3 rounded-xl neo-card-inset text-center">
            <p className="text-[11px] font-semibold text-secondary">
              تێبینی بۆ تاقیکردنەوە: ناوی بەکارهێنەر <span className="font-bold text-primary font-mono">admin</span> و وشەی نهێنی <span className="font-bold text-primary font-mono">admin123</span>
            </p>
          </div>

          {/* Footer Branding */}
          <div className="mt-6 text-center">
            <span className="text-[11px] font-semibold text-muted">
              © Market POS System • Neumorphism Edition
            </span>
          </div>
        </NeoCard>
      </div>
    </div>
  );
};

export default Login;
