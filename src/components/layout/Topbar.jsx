import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Bell,
  Calendar,
  User,
  Shield,
  ChevronDown,
  Database,
  Cloud,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Breadcrumbs from './Breadcrumbs';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import Button from '../common/Button';
import NetworkStatusBadge from './NetworkStatusBadge';
import DataManagementModal from '../common/DataManagementModal';
import CloudSyncModal from '../common/CloudSyncModal';
import AuditTrailModal from '../common/AuditTrailModal';
import { summarizeFmdExpiries } from '../../services/fmd/fmdExpiryService';

function getStoredSessionUser() {
  try {
    const raw = sessionStorage.getItem('tenderflow_officer');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.name || parsed.email)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export default function Topbar({ onToggleSidebar }) {
  const {
    financialYears,
    activeFY,
    setActiveFY,
    toasts,
    fmdList,
    workOrders,
    billingList,
    isSyncModalOpen,
    setIsSyncModalOpen,
    openSyncModal,
    isBackendConnected,
  } = useApp();

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const sessionUser = getStoredSessionUser();
  const hasToken = Boolean(sessionStorage.getItem('tenderflow_token'));
  const displayName = sessionUser?.name || 'Local Workspace';
  const displayRole = sessionUser?.role || (hasToken ? 'Signed In' : 'Offline Workspace');
  const displayEmail = sessionUser?.email || 'Saved on this device';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const fmdExpirySummary = summarizeFmdExpiries(fmdList || []);
  const alertBadgeCount = (fmdExpirySummary.urgentCount || 0) + (toasts.length > 0 ? 1 : 0);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 w-full items-center justify-between border-b border-hairline bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
        {/* Left: Navigation toggle & Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border border-hairline-strong bg-surface text-ink-secondary hover:text-ink transition-colors"
            aria-label="Toggle navigation"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Breadcrumbs />
        </div>

        {/* Right: Connectivity, Sync, Backup, Active FY, Alerts, Account */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <NetworkStatusBadge />

          <button
            type="button"
            onClick={() => setDataModalOpen(true)}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-hairline-strong bg-surface text-ink-secondary hover:text-ink hover:bg-surface-hover transition-colors"
            title="Download or restore workspace backups"
          >
            <Database className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
            <span>Backup</span>
          </button>

          <button
            type="button"
            onClick={openSyncModal}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt-600 ${
              isBackendConnected
                ? 'bg-cobalt-50 text-cobalt-700 border-cobalt-200 hover:bg-cobalt-100/70'
                : 'bg-surface text-ink-secondary border-hairline-strong hover:text-ink hover:bg-surface-hover'
            }`}
            title="Review differences and synchronize with cloud"
          >
            <Cloud className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
            <span className="hidden sm:inline">Cloud Sync</span>
          </button>

          <span className="hidden sm:block h-4 w-px bg-hairline-strong" aria-hidden="true" />

          {/* Global Financial Year Switcher */}
          <div className="flex items-center gap-1.5 rounded-md border border-hairline-strong bg-surface px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-ink-muted shrink-0 stroke-[1.75]" />
            <span className="hidden lg:inline text-[11px] font-medium text-ink-muted">FY</span>
            <select
              value={activeFY}
              onChange={(e) => setActiveFY(e.target.value)}
              disabled={financialYears.length === 0}
              className="bg-transparent text-xs font-semibold font-mono tabular-nums text-ink focus:outline-none cursor-pointer max-w-[92px] sm:max-w-none disabled:opacity-60 disabled:cursor-not-allowed"
              title={financialYears.length > 0 ? 'Switch Active Financial Year' : 'Create a Financial Year first'}
              aria-label="Switch Active Financial Year"
            >
              {financialYears.length === 0 ? (
                <option value="">No FY set</option>
              ) : (
                financialYears.map((fy) => (
                  <option key={fy.id || fy._id} value={fy.label}>
                    {fy.label}{fy.status === 'Active' ? ' (Active)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Alerts & Activity */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="relative flex h-8 w-8 items-center justify-center rounded-md border border-hairline-strong bg-surface text-ink-secondary hover:text-ink hover:bg-surface-hover transition-colors"
              title="Notifications and expiry alerts"
              aria-label="Notifications and expiry alerts"
            >
              <Bell className="h-3.5 w-3.5 stroke-[1.75]" />
              {alertBadgeCount > 0 && (
                <span
                  className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
                    fmdExpirySummary.expiredCount > 0 ? 'bg-rose-600' : 'bg-cobalt-600'
                  }`}
                />
              )}
            </button>

            {notificationsOpen && (
              <div className="animate-popover-enter absolute right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-24px)] rounded-lg border border-hairline bg-surface p-3 shadow-elevated z-50">
                <div className="flex items-center justify-between border-b border-hairline pb-2 mb-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                    Operational Alerts &amp; Feed
                  </h4>
                  <span className="text-[11px] font-mono text-ink-muted">{toasts.length}</span>
                </div>

                {fmdExpirySummary.urgentCount > 0 && (
                  <Link
                    to="/fmd-sd"
                    onClick={() => setNotificationsOpen(false)}
                    className="mb-2 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-900 hover:bg-amber-100/70 transition-colors"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <div>
                      <div className="font-semibold">
                        {fmdExpirySummary.urgentCount} Deposit Expiry Alert(s)
                      </div>
                      <div className="text-[11px] text-amber-800">
                        {fmdExpirySummary.expiredCount} expired &middot; {fmdExpirySummary.expiringSoonCount} expiring within 30 days
                      </div>
                    </div>
                  </Link>
                )}

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {toasts.length === 0 ? (
                    <p className="text-xs text-ink-muted py-4 text-center">No recent activity alerts</p>
                  ) : (
                    toasts.map((t) => (
                      <div
                        key={t.id}
                        className="text-xs px-2.5 py-2 rounded-md bg-surface-subtle border border-hairline"
                      >
                        <div className="font-medium text-ink">{t.title}</div>
                        <div className="text-ink-secondary text-[11px] mt-0.5 leading-snug">{t.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Workspace Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-md border border-hairline-strong bg-surface py-1 pl-1.5 pr-2 hover:bg-surface-hover transition-colors"
              aria-label="Workspace profile menu"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded bg-navy-900 text-[10px] font-semibold text-white shrink-0">
                {initials || 'TF'}
              </div>
              <span className="hidden md:block text-xs font-medium text-ink leading-none max-w-[115px] truncate">
                {displayName}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted shrink-0" />
            </button>

            {profileOpen && (
              <div className="animate-popover-enter absolute right-0 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-lg border border-hairline bg-surface p-1.5 shadow-elevated z-50">
                <div className="border-b border-hairline px-3 py-2.5">
                  <p className="text-xs font-semibold text-ink truncate">{displayName}</p>
                  <p className="text-[11px] text-ink-muted truncate mt-0.5">{displayEmail}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${
                        hasToken ? 'bg-emerald-600' : 'bg-cobalt-600'
                      }`}
                    />
                    <span className="text-[11px] font-medium text-ink-secondary">{displayRole}</span>
                  </div>
                </div>

                <div className="py-1 text-xs space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-ink-secondary hover:bg-surface-hover hover:text-ink transition-colors text-left"
                  >
                    <User className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span>Workspace Status &amp; Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setDataModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-ink-secondary hover:bg-surface-hover hover:text-ink transition-colors text-left"
                  >
                    <Database className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span>Backups &amp; Storage</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setAuditModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-ink-secondary hover:bg-surface-hover hover:text-ink transition-colors text-left"
                  >
                    <Shield className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span>Activity History</span>
                  </button>
                </div>

                <div className="border-t border-hairline pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      openSyncModal();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-cobalt-700 hover:bg-cobalt-50 font-medium transition-colors text-left"
                  >
                    <Cloud className="h-3.5 w-3.5 shrink-0" />
                    <span>Cloud Synchronization</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Workspace Status & Account Modal */}
      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Workspace & Account Overview"
        subtitle="Device storage, cloud connection status, and active portfolio summary"
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setProfileModalOpen(false)} className="w-full sm:w-auto">
            Close
          </Button>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-hairline">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-sm font-semibold text-white">
              {initials || 'TF'}
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-ink">{displayName}</h4>
              <p className="text-xs text-ink-secondary">{displayRole}</p>
              <span className="mt-1 inline-block text-[11px] font-mono text-ink-muted">{displayEmail}</span>
            </div>
          </div>

          <dl className="divide-y divide-hairline text-xs">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Workspace Mode</dt>
              <dd className="font-medium text-ink text-right flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Saved on Device (Works Offline)
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Active Financial Year</dt>
              <dd className="font-mono font-semibold text-ink text-right">
                {activeFY ? `FY ${activeFY}` : 'Not configured'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Active Ledger Records</dt>
              <dd className="font-mono text-ink text-right">
                {workOrders.length} Work Orders &middot; {billingList.length} Bills
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-ink-muted">Cloud Sync Status</dt>
              <dd className="font-medium text-right">
                {isBackendConnected ? (
                  <span className="text-emerald-700">Connected (Ready to Sync)</span>
                ) : (
                  <span className="text-ink-secondary">Offline Mode</span>
                )}
              </dd>
            </div>
          </dl>

          <p className="text-[11.5px] text-ink-muted leading-relaxed pt-1">
            All work orders, billing calculations, and exports save automatically on your device first. Use{' '}
            <strong className="text-ink">Cloud Sync</strong> whenever you want to sync records across devices.
          </p>
        </div>
      </Modal>

      <DataManagementModal isOpen={dataModalOpen} onClose={() => setDataModalOpen(false)} />
      <CloudSyncModal isOpen={isSyncModalOpen} onClose={() => setIsSyncModalOpen(false)} />
      <AuditTrailModal isOpen={auditModalOpen} onClose={() => setAuditModalOpen(false)} />
    </>
  );
}
