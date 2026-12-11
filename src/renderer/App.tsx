import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import type { SafeUser } from '../models';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import SalesHistory from './pages/SalesHistory';
import Debts from './pages/Debts';
import Suppliers from './pages/Suppliers';
import Returns from './pages/Returns';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export const App: React.FC = () => {
  // Current authenticated user state
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(() => {
    try {
      const saved = sessionStorage.getItem('pos_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Live Clock ticker matching Python components/__init__.py LiveClockLabel
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      const dateStr = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}`;
      setCurrentTime(`${dateStr} | ${timeStr}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLoginSuccess = (user: SafeUser) => {
    setCurrentUser(user);
    try {
      sessionStorage.setItem('pos_current_user', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    if (confirm('ئایا دڵنیایت لە چوونەدەرەوە لە هەژمارەکەت؟')) {
      setCurrentUser(null);
      try {
        sessionStorage.removeItem('pos_current_user');
      } catch (e) {
        console.error(e);
      }
    }
  };

  // If user is not logged in, show the Login page
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const navItems = [
    { to: '/', label: 'داشبۆرد', icon: '📊' },
    { to: '/products', label: 'بەرهەمەکان', icon: '📦' },
    { to: '/sales', label: 'فرۆشتن (POS)', icon: '🛒' },
    { to: '/sales-history', label: 'مێژووی فرۆشتن', icon: '📜' },
    { to: '/debts', label: 'قەرزەکان', icon: '💰' },
    { to: '/suppliers', label: 'دابینکەرەکان', icon: '🚚' },
    { to: '/returns', label: 'گەڕاوەکان', icon: '↩️' },
    { to: '/reports', label: 'ڕاپۆرتەکان', icon: '📈' },
    { to: '/settings', label: 'ڕێکخستن', icon: '⚙️' },
  ];

  return (
    <HashRouter>
      <div className="flex h-screen w-screen overflow-hidden bg-main text-text select-none" dir="rtl">
        {/* Main Workspace Area (Left in RTL) */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Neumorphic Topbar */}
          <header className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between z-10 shadow-[0_2px_8px_rgba(197,204,214,0.35)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl neo-raised-sm flex items-center justify-center text-primary text-xl border border-[rgba(255,255,255,0.8)]">
                🛒
              </div>
              <div>
                <h1 className="text-base font-black text-text leading-tight tracking-tight">
                  سیستەمی کاشێری و مارکێت
                </h1>
                <span className="text-[11px] font-semibold text-secondary">
                  Market POS System • Soft UI
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              {/* Live Clock Ticker */}
              <div className="neo-inset-sm px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold text-secondary flex items-center gap-2 border border-[rgba(255,255,255,0.4)]">
                <span>🕒</span>
                <span>{currentTime}</span>
              </div>

              {/* User badge */}
              <div className="neo-raised-xs px-3.5 py-1.5 rounded-xl text-xs font-bold text-primary flex items-center gap-2 border border-[rgba(255,255,255,0.8)] bg-surface">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                <span>
                  {currentUser.full_name} ({currentUser.role === 'admin' ? 'بەڕێوەبەر' : 'کاشێر'})
                </span>
              </div>
            </div>
          </header>

          {/* Page Content View Container */}
          <div className="flex-1 p-6 overflow-y-auto bg-main">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/products" element={<Products />} />
              <Route path="/sales" element={<Sales />} />
              <Route path="/sales-history" element={<SalesHistory />} />
              <Route path="/debts" element={<Debts />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/returns" element={<Returns />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>

        {/* Right-Mounted Kurdish RTL Navigation Sidebar */}
        <aside className="w-[220px] bg-surface border-l border-border flex flex-col justify-between p-3.5 select-none z-20 shadow-[inset_1px_0_0_rgba(255,255,255,0.7)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-3 py-1.5">
              <span className="text-[11px] font-black text-muted uppercase tracking-wider">
                مێنیوی سەرەکی
              </span>
              <span className="text-[10px] font-bold text-primary neo-inset-sm px-2 py-0.5 rounded-md">
                POS v2
              </span>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all ${
                      isActive
                        ? 'neo-inset text-primary border-r-4 border-r-primary shadow-[inset_2px_2px_4px_#C5CCD6,inset_-2px_-2px_4px_#FFFFFF]'
                        : 'text-secondary hover:text-text hover:bg-surface-hover hover:neo-raised-xs'
                    }`
                  }
                >
                  <span className="text-base">{item.icon}</span>
                  <span className="tracking-tight">{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Actions: Logout and Close Window */}
          <div className="pt-3 border-t border-border space-y-2">
            <button
              onClick={handleLogout}
              className="w-full neo-raised-xs hover:neo-inset-sm text-secondary hover:text-primary py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-border bg-surface transition-all"
            >
              <span>🔒</span>
              <span>دەرچوون لە هەژمار</span>
            </button>

            <button
              onClick={() => {
                if (confirm('ئایا دڵنیایت لە داخستنی بەرنامە؟')) {
                  window.close();
                }
              }}
              className="w-full neo-raised-xs hover:neo-inset-sm text-danger hover:text-danger-hover py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-[rgba(217,72,95,0.2)] bg-surface transition-all"
            >
              <span>🚪</span>
              <span>داخستنی بەرنامە</span>
            </button>
          </div>
        </aside>
      </div>
    </HashRouter>
  );
};

export default App;
