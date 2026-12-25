import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  History,
  Wallet,
  Truck,
  RotateCcw,
  BarChart3,
  Settings as SettingsIcon,
  Clock,
  LogOut,
  Power,
  Menu,
  X,
  Store,
} from 'lucide-react';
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
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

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

  // Safe focus recovery & diagnostic shortcut (Ctrl+Shift+D)
  useEffect(() => {
    const recoverFocusAndOverlays = (reason: string) => {
      const openBackdrops = document.querySelectorAll('.modal-backdrop').length;
      if (openBackdrops === 0) {
        document.body.style.pointerEvents = '';
        document.documentElement.style.pointerEvents = '';
        document.querySelectorAll('[inert]').forEach((el) => el.removeAttribute('inert'));
      }

      if (reason === 'shortcut') {
        const active = document.activeElement as HTMLElement | null;
        const disabledInputs = document.querySelectorAll('input:disabled, textarea:disabled, select:disabled').length;
        console.info('[FocusDiag]', {
          activeTag: active?.tagName || null,
          activeId: active?.id || null,
          activeClass: active?.className || null,
          openModals: openBackdrops,
          disabledInputs,
        });
      }

      const active = document.activeElement as HTMLElement | null;
      if (!active || active === document.body || active === document.documentElement) {
        const candidate = document.querySelector<HTMLElement>(
          '.modal-backdrop input:not([disabled]), main input:not([disabled]):not([type="hidden"])'
        );
        candidate?.focus();
      }
    };

    const handleWindowFocus = () => {
      requestAnimationFrame(() => recoverFocusAndOverlays('window-focus'));
    };

    const handleDiagnosticShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        recoverFocusAndOverlays('shortcut');
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('keydown', handleDiagnosticShortcut);
    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('keydown', handleDiagnosticShortcut);
    };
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
    { to: '/', label: 'داشبۆرد', icon: <LayoutDashboard size={17} strokeWidth={2} /> },
    { to: '/products', label: 'بەرهەمەکان', icon: <Package size={17} strokeWidth={2} /> },
    { to: '/sales', label: 'فرۆشتن (POS)', icon: <ShoppingCart size={17} strokeWidth={2} /> },
    { to: '/sales-history', label: 'مێژووی فرۆشتن', icon: <History size={17} strokeWidth={2} /> },
    { to: '/debts', label: 'قەرزەکان', icon: <Wallet size={17} strokeWidth={2} /> },
    { to: '/suppliers', label: 'دابینکەرەکان', icon: <Truck size={17} strokeWidth={2} /> },
    { to: '/returns', label: 'گەڕاوەکان', icon: <RotateCcw size={17} strokeWidth={2} /> },
    { to: '/reports', label: 'ڕاپۆرتەکان', icon: <BarChart3 size={17} strokeWidth={2} /> },
    { to: '/settings', label: 'ڕێکخستن', icon: <SettingsIcon size={17} strokeWidth={2} /> },
  ];

  return (
    <HashRouter>
      <div className="flex h-screen w-screen overflow-hidden bg-main text-text select-none relative" dir="rtl">
        {/* Main Workspace Area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Minimalist Topbar */}
          <header className="h-16 bg-surface border-b border-border px-4 md:px-6 flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-hover flex items-center justify-center text-text transition-all"
                aria-label="کردنەوەی مێنیو"
              >
                <Menu size={18} />
              </button>
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center flex-shrink-0">
                <Store size={19} strokeWidth={2} />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-black text-text leading-tight tracking-tight">
                  سیستەمی کاشێری و مارکێت
                </h1>
                <span className="text-[11px] font-medium text-secondary">
                  Market POS System
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3.5">
              {/* Live Clock Ticker */}
              <div className="hidden sm:flex neo-inset-sm px-3 py-1.5 rounded-xl text-xs font-mono font-bold text-secondary items-center gap-2 tabular-nums">
                <Clock size={14} strokeWidth={2} />
                <span>{currentTime}</span>
              </div>

              {/* User badge */}
              <div className="neo-raised-xs px-3 py-1.5 rounded-xl text-xs font-bold text-text flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                <span className="truncate">
                  {currentUser.full_name} ({currentUser.role === 'admin' ? 'بەڕێوەبەر' : 'کاشێر'})
                </span>
              </div>
            </div>
          </header>

          {/* Page Content View Container */}
          <div className="flex-1 p-4 md:p-6 overflow-y-auto bg-main">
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

        {/* Mobile/Tablet Backdrop */}
        {isMobileNavOpen && (
          <div
            className="fixed inset-0 z-30 lg:hidden modal-backdrop"
            onClick={() => setIsMobileNavOpen(false)}
          />
        )}

        {/* Navigation Sidebar (Desktop persistent + Mobile/Tablet slide-over) */}
        <aside
          className={`${
            isMobileNavOpen ? 'flex fixed inset-y-0 left-0 z-40' : 'hidden lg:flex'
          } w-[220px] bg-surface border-r border-border flex-col justify-between p-3.5 select-none flex-shrink-0`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
                مێنیوی سەرەکی
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-secondary neo-inset-sm px-2 py-0.5 rounded-md">
                  POS v2
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="lg:hidden w-6 h-6 rounded-md hover:bg-surface-hover flex items-center justify-center text-secondary"
                  aria-label="داخستنی مێنیو"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setIsMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all ${
                      isActive
                        ? 'bg-primary text-white shadow-[0_2px_6px_rgba(15,23,42,0.18)]'
                        : 'text-secondary hover:text-text hover:bg-surface-hover'
                    }`
                  }
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="tracking-tight">{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Bottom Actions: Logout and Close Window */}
          <div className="pt-3 border-t border-border space-y-2">
            <button
              onClick={handleLogout}
              className="w-full neo-raised-xs hover:bg-surface-hover text-secondary hover:text-text py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <LogOut size={14} />
              <span>دەرچوون لە هەژمار</span>
            </button>

            <button
              onClick={() => {
                if (confirm('ئایا دڵنیایت لە داخستنی بەرنامە؟')) {
                  window.close();
                }
              }}
              className="w-full hover:bg-danger-soft text-danger hover:text-danger-hover py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-border bg-surface transition-all"
            >
              <Power size={14} />
              <span>داخستنی بەرنامە</span>
            </button>
          </div>
        </aside>
      </div>
    </HashRouter>
  );
};

export default App;
