import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ToastContainer from '../common/Toast';
import PwaNotification from '../common/PwaNotification';
import { useApp } from '../../context/AppContext';

export default function Layout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toasts, removeToast } = useApp();
  const location = useLocation();

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 768) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink flex w-full overflow-x-hidden">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
      <PwaNotification />

      {/* Desktop Navigation Rail */}
      <div className="hidden md:block">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((prev) => !prev)}
        />
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-ink/40 transition-opacity duration-200"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-64 max-w-[85vw] z-50 shadow-modal">
            <Sidebar
              collapsed={false}
              onToggle={() => setMobileMenuOpen(false)}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 max-w-full overflow-x-hidden transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'md:pl-16' : 'md:pl-60'
        }`}
      >
        <Topbar onToggleSidebar={handleToggleSidebar} />

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-7 min-w-0">
          <div key={location.pathname} className="animate-page-enter min-w-0">
            <Outlet />
          </div>
        </main>

        <footer className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 pt-2">
          <div className="border-t border-hairline pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>
              <span className="font-medium text-ink-secondary">TenderFlow ERP</span> &copy; {new Date().getFullYear()} &middot; Works, Contracts, Billing &amp; Security Deposits
            </span>
            <span className="text-[11px] text-ink-faint">
              Offline Ready &middot; Word, Excel &amp; PDF Exports
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
