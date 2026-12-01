import React, { useState, useRef, useEffect } from 'react';
import { Wifi, WifiOff, Database, Cloud, HardDrive, X } from 'lucide-react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useApp } from '../../context/AppContext';
import DataManagementModal from '../common/DataManagementModal';

/**
 * NetworkStatusBadge
 * Real-time browser, local IndexedDB, and cloud backend status indicator.
 */
export default function NetworkStatusBadge() {
  const { isOnline } = useNetworkStatus();
  const { isBackendConnected, openSyncModal } = useApp();
  const [open, setOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  let dotColor = 'bg-emerald-600';
  let statusTextColor = 'text-emerald-800';
  let label = 'Online';

  if (!isOnline) {
    dotColor = 'bg-rose-600';
    statusTextColor = 'text-rose-800';
    label = 'Offline';
  } else if (!isBackendConnected) {
    dotColor = 'bg-amber-600';
    statusTextColor = 'text-ink-secondary';
    label = 'Local Mode';
  }

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium border border-hairline-strong bg-surface hover:bg-surface-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt-700"
        title="View network and local storage status"
      >
        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`} />
        <span className={`hidden sm:inline ${statusTextColor}`}>{label}</span>
        {!isOnline && <WifiOff className="h-3.5 w-3.5 text-rose-600 sm:hidden" />}
      </button>

      {open && (
        <div className="animate-popover-enter absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] rounded-lg border border-hairline bg-surface p-4 shadow-elevated z-50 text-ink">
          <div className="flex items-center justify-between border-b border-hairline pb-2.5 mb-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
              Storage &amp; Connectivity
            </h4>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-ink-muted hover:text-ink p-0.5 rounded"
              aria-label="Close status popover"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <dl className="divide-y divide-hairline text-xs">
            <div className="py-2 flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-secondary">
                {isOnline ? <Wifi className="h-3.5 w-3.5 text-emerald-700" /> : <WifiOff className="h-3.5 w-3.5 text-rose-600" />}
                <span>Internet Connection</span>
              </dt>
              <dd className={`font-medium ${isOnline ? 'text-emerald-800' : 'text-rose-700'}`}>
                {isOnline ? 'Online' : 'Offline'}
              </dd>
            </div>

            <div className="py-2 flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-secondary">
                <HardDrive className="h-3.5 w-3.5 text-cobalt-700" />
                <span>Offline Access</span>
              </dt>
              <dd className="font-medium text-ink">Ready</dd>
            </div>

            <div className="py-2 flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-secondary">
                <Database className="h-3.5 w-3.5 text-ink-muted" />
                <span>Device Storage</span>
              </dt>
              <dd className="font-medium text-[11.5px] text-ink">Active</dd>
            </div>

            <div className="py-2 flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-secondary">
                <Cloud className="h-3.5 w-3.5 text-ink-muted" />
                <span>Cloud Sync Server</span>
              </dt>
              <dd className={`font-medium ${isBackendConnected ? 'text-emerald-800' : 'text-amber-800'}`}>
                {isBackendConnected ? 'Connected' : 'Offline Mode'}
              </dd>
            </div>
          </dl>

          <p className="text-[11px] text-ink-muted leading-relaxed pt-2 border-t border-hairline">
            {isOnline
              ? 'All work orders, billing, and records save automatically on this device.'
              : 'You are offline. All modules and document exports continue working seamlessly.'}
          </p>

          <div className="mt-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSyncModal();
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md border border-cobalt-200 bg-cobalt-50 hover:bg-cobalt-100/70 text-xs font-medium text-cobalt-800 transition-colors"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>Open Cloud Sync</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setDataModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md border border-hairline-strong bg-surface hover:bg-surface-subtle text-xs font-medium text-ink-secondary transition-colors"
            >
              <Database className="h-3.5 w-3.5" />
              <span>Manage Backups</span>
            </button>
          </div>
        </div>
      )}

      <DataManagementModal isOpen={dataModalOpen} onClose={() => setDataModalOpen(false)} />
    </div>
  );
}
