import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';
import {
  Cloud,
  CloudOff,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Layers,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { syncService } from '../../services/sync/syncService';
import { api } from '../../services/apiClient';

export default function CloudSyncModal({ isOpen, onClose }) {
  const { dataService, addToast, refreshLocalData } = useApp();

  const [loading, setLoading] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [diffReport, setDiffReport] = useState(null);
  const [conflictResolutions, setConflictResolutions] = useState({});
  const [uploadAttachments, setUploadAttachments] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');
  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);
  const [safetyBackupVerified, setSafetyBackupVerified] = useState(syncService.hasValidSafetyBackup());
  const [backupDetails, setBackupDetails] = useState(syncService.latestBackupToken);

  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(sessionStorage.getItem('tenderflow_token')));

  const handleCloudLogin = async (e) => {
    if (e) e.preventDefault();
    try {
      setAuthLoading(true);
      const res = await api.auth.login({
        email: authEmail,
        password: authPassword,
      });

      if (res?.data?.token) {
        sessionStorage.setItem('tenderflow_token', res.data.token);
        if (res.data.user) {
          sessionStorage.setItem('tenderflow_officer', JSON.stringify(res.data.user));
        }
        setIsAuthenticated(true);
        addToast({
          type: 'success',
          title: 'Cloud Session Connected',
          message: `Signed in as ${res.data.user?.name || authEmail}`,
        });
        await runInspection();
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Authentication Failed',
        message: err.message || 'Invalid credentials',
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const runInspection = async () => {
    try {
      setInspecting(true);
      const report = await syncService.inspectSyncDifferences();
      setDiffReport(report);
      setIsAuthenticated(Boolean(sessionStorage.getItem('tenderflow_token')));

      const initialResolutions = {};
      if (report.modules) {
        Object.values(report.modules).forEach((mod) => {
          mod.conflicts.forEach((c) => {
            initialResolutions[c.id] = 'keep_local';
          });
        });
      }
      setConflictResolutions(initialResolutions);

      setSafetyBackupVerified(syncService.hasValidSafetyBackup());
      setBackupDetails(syncService.latestBackupToken);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Inspection Failed',
        message: err.message,
      });
    } finally {
      setInspecting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSafetyBackupVerified(syncService.hasValidSafetyBackup());
      setBackupDetails(syncService.latestBackupToken);
      runInspection();
    }
  }, [isOpen]);

  const handleExportSafetyBackup = async () => {
    try {
      setLoading(true);
      const res = await dataService.exportBackupJson();
      syncService.setBackupVerified(res);
      setSafetyBackupVerified(true);
      setBackupDetails(syncService.latestBackupToken);

      addToast({
        type: 'success',
        title: 'Safety Backup Verified',
        message: `Snapshot ${res.filename} saved. Cloud sync unlocked.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Backup Failed',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResolutionChange = (recordId, choice) => {
    setConflictResolutions((prev) => ({
      ...prev,
      [recordId]: choice,
    }));
  };

  const handleApplySync = async () => {
    try {
      setLoading(true);
      const syncResult = await syncService.executeReviewedSync(diffReport, conflictResolutions, {
        uploadAttachments,
      });

      if (refreshLocalData) {
        await refreshLocalData();
      }

      addToast({
        type: 'success',
        title: 'Synchronization Complete',
        message: `${syncResult.uploaded} uploaded, ${syncResult.downloaded} downloaded, ${syncResult.conflictsResolved} resolved.`,
      });

      setConfirmSyncOpen(false);
      onClose();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Sync Execution Error',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const summary = diffReport?.summary || {
    pendingUploadCount: 0,
    pendingDownloadCount: 0,
    conflictCount: 0,
    syncedCount: 0,
    totalDifferences: 0,
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Cloud Sync &amp; Reconciliation"
        subtitle="Compare changes and sync your device records with your online workspace"
        size="xl"
        footer={
          <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-3">
            <span className="text-[11px] text-ink-muted">
              A safety backup is required before syncing changes.
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                variant="secondary"
                onClick={runInspection}
                disabled={inspecting || loading}
                icon={RefreshCw}
              >
                Re-inspect
              </Button>
              <Button variant="secondary" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => setConfirmSyncOpen(true)}
                disabled={
                  loading ||
                  inspecting ||
                  !diffReport?.canSync ||
                  !safetyBackupVerified ||
                  summary.totalDifferences === 0
                }
                icon={Cloud}
              >
                Apply Sync ({summary.totalDifferences})
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Safety Backup Gate */}
          <div
            className={`p-3.5 rounded-lg border border-hairline border-l-[3px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              safetyBackupVerified
                ? 'border-l-[#15573B] bg-[#ECF6F0]/50'
                : 'border-l-[#B45309] bg-[#FCF6E8]/60'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {safetyBackupVerified ? (
                <ShieldCheck className="h-4 w-4 text-[#15573B] shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#804E0D] shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="text-xs font-semibold text-ink">
                  {safetyBackupVerified ? 'Safety Backup Verified' : 'Safety Gate: Backup Required'}
                </h4>
                <p className="text-[11.5px] text-ink-secondary mt-0.5">
                  {safetyBackupVerified
                    ? `Backup "${backupDetails?.filename}" saved at ${new Date(
                        backupDetails?.timestamp || Date.now()
                      ).toLocaleTimeString()}.`
                    : 'Download a safety backup before syncing records with your cloud workspace.'}
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant={safetyBackupVerified ? 'secondary' : 'primary'}
              onClick={handleExportSafetyBackup}
              disabled={loading}
              icon={Download}
              className="shrink-0 w-full sm:w-auto"
            >
              {safetyBackupVerified ? 'New Backup' : 'Download Backup First'}
            </Button>
          </div>

          {/* Connection & Session Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-hairline rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface text-xs">
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-ink-muted">Cloud Server</span>
              <span
                className={`font-medium ${
                  diffReport?.healthStatus?.isConnected ? 'text-[#15573B]' : 'text-[#A61B1B]'
                }`}
              >
                {diffReport?.healthStatus?.isConnected ? 'Connected' : 'Offline'}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-ink-muted">Account</span>
              <div className="flex items-center gap-2">
                <span className={`font-medium ${isAuthenticated ? 'text-[#15573B]' : 'text-[#804E0D]'}`}>
                  {isAuthenticated ? 'Signed In' : 'Sign-In Required'}
                </span>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.removeItem('tenderflow_token');
                      sessionStorage.removeItem('tenderflow_officer');
                      setIsAuthenticated(false);
                      addToast({ type: 'info', title: 'Signed Out', message: 'Signed out of cloud sync session.' });
                      runInspection();
                    }}
                    className="text-[11px] text-ink-muted hover:text-[#A61B1B] underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-ink-muted">Differences</span>
              <span className="font-mono font-semibold tabular-nums text-cobalt-700">
                {summary.totalDifferences}
              </span>
            </div>
          </div>

          {/* Cloud Account Auth Prompt */}
          {diffReport && !diffReport.canSync && diffReport.isUnauthorized && (
            <div className="p-4 rounded-lg border border-hairline bg-surface-subtle/60 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-[#804E0D] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-ink">Cloud Account Sign-In Required</h4>
                  <p className="text-[11.5px] text-ink-secondary mt-0.5">
                    Sign in to your account before inspecting or syncing cloud records.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCloudLogin} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] font-medium text-ink-secondary mb-1">Account Email</label>
                  <input
                    type="email"
                    placeholder="name@company.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-md border border-hairline-strong bg-surface text-ink focus:outline-none focus:border-cobalt-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-ink-secondary mb-1">Password</label>
                  <input
                    type="password"
                    placeholder="Enter password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-md border border-hairline-strong bg-surface text-ink focus:outline-none focus:border-cobalt-600"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={authLoading}
                  icon={ShieldCheck}
                  className="w-full"
                >
                  {authLoading ? 'Signing in...' : 'Authenticate'}
                </Button>
              </form>
            </div>
          )}

          {/* Offline Notice */}
          {diffReport && !diffReport.canSync && !diffReport.isUnauthorized && (
            <div className="p-3.5 rounded-lg border border-hairline border-l-[3px] border-l-[#A61B1B] bg-[#FDF7F7] flex items-start gap-2.5 text-xs">
              <CloudOff className="h-4 w-4 text-[#A61B1B] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-ink">Cloud Server Unreachable</h4>
                <p className="text-ink-secondary mt-0.5 leading-relaxed">
                  {diffReport.reason || 'All work orders, billing, and exports remain fully available offline on this device.'}
                </p>
              </div>
            </div>
          )}

          {/* Reconciliation Tabs & Inspector */}
          {diffReport?.canSync && (
            <div className="rounded-lg border border-hairline bg-surface overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-hairline divide-x divide-y sm:divide-y-0 divide-hairline bg-surface-subtle/40">
                {[
                  { id: 'uploads', label: 'Uploads', count: summary.pendingUploadCount, icon: ArrowUpRight },
                  { id: 'downloads', label: 'Downloads', count: summary.pendingDownloadCount, icon: ArrowDownLeft },
                  { id: 'conflicts', label: 'Conflicts', count: summary.conflictCount, icon: AlertTriangle },
                  { id: 'summary', label: 'In Sync', count: summary.syncedCount, icon: CheckCircle2 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2.5 text-left transition-colors ${
                        active ? 'bg-surface border-b-2 border-b-cobalt-700' : 'hover:bg-surface-hover'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span className={active ? 'font-medium text-ink' : ''}>{tab.label}</span>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="font-mono text-base font-semibold tabular-nums text-ink mt-0.5">
                        {tab.count}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 space-y-3 max-h-[360px] overflow-y-auto">
                {Object.entries(diffReport.modules || {}).map(([modKey, modReport]) => {
                  const filteredUploads = activeTab === 'downloads' || activeTab === 'conflicts' ? [] : modReport.pendingUploads;
                  const filteredDownloads = activeTab === 'uploads' || activeTab === 'conflicts' ? [] : modReport.pendingDownloads;
                  const filteredConflicts = activeTab === 'uploads' || activeTab === 'downloads' ? [] : modReport.conflicts;

                  const hasItems =
                    (activeTab === 'summary' &&
                      (modReport.pendingUploads.length > 0 ||
                        modReport.pendingDownloads.length > 0 ||
                        modReport.conflicts.length > 0)) ||
                    (activeTab === 'uploads' && modReport.pendingUploads.length > 0) ||
                    (activeTab === 'downloads' && modReport.pendingDownloads.length > 0) ||
                    (activeTab === 'conflicts' && modReport.conflicts.length > 0) ||
                    activeTab === 'all';

                  if (!hasItems) return null;

                  return (
                    <div key={modKey} className="border border-hairline rounded-md p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5 text-cobalt-700" />
                          <h4 className="text-xs font-semibold text-ink">{modReport.label}</h4>
                          <span className="text-[11px] font-mono text-ink-muted">
                            Local {modReport.totalLocal} &middot; Cloud {modReport.totalRemote}
                          </span>
                        </div>
                      </div>

                      {filteredConflicts.map((c) => (
                        <div key={c.id} className="p-2.5 rounded border border-hairline bg-surface-subtle/60 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-ink">
                              {c.title} <span className="font-mono text-ink-muted">({c.key})</span>
                            </span>
                            <span className="text-[10.5px] font-mono text-[#804E0D]">
                              {c.diffs.length} diff(s)
                            </span>
                          </div>

                          <div className="bg-surface rounded border border-hairline overflow-hidden">
                            <table className="w-full text-left text-[11px]">
                              <thead className="bg-surface-subtle text-ink-secondary border-b border-hairline">
                                <tr>
                                  <th className="py-1 px-2 font-medium">Field</th>
                                  <th className="py-1 px-2 font-medium text-cobalt-700">Local</th>
                                  <th className="py-1 px-2 font-medium text-[#15573B]">Cloud</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-hairline">
                                {c.diffs.map((d) => (
                                  <tr key={d.field}>
                                    <td className="py-1 px-2 font-mono text-ink-muted">{d.field}</td>
                                    <td className="py-1 px-2 text-ink">{String(d.localValue ?? '—')}</td>
                                    <td className="py-1 px-2 text-ink">{String(d.cloudValue ?? '—')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-ink-secondary">
                            <span className="font-medium text-ink">Resolution:</span>
                            {[
                              { val: 'keep_local', label: 'Keep Local' },
                              { val: 'keep_cloud', label: 'Keep Cloud' },
                              { val: 'keep_both', label: 'Keep Both' },
                            ].map((opt) => (
                              <label key={opt.val} className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`res-${c.id}`}
                                  value={opt.val}
                                  checked={conflictResolutions[c.id] === opt.val}
                                  onChange={() => handleResolutionChange(c.id, opt.val)}
                                  className="text-cobalt-700 focus:ring-cobalt-700"
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}

                      {filteredUploads.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded border border-hairline bg-surface-hover text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <ArrowUpRight className="h-3.5 w-3.5 text-cobalt-700" />
                            <span className="font-medium text-ink">{u.title}</span>
                            <span className="text-[11px] text-ink-muted font-mono">{u.key}</span>
                          </div>
                          <span className="text-[11px] font-medium text-cobalt-700">Upload</span>
                        </div>
                      ))}

                      {filteredDownloads.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded border border-hairline bg-surface-hover text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <ArrowDownLeft className="h-3.5 w-3.5 text-ink-secondary" />
                            <span className="font-medium text-ink">{d.title}</span>
                            <span className="text-[11px] text-ink-muted font-mono">{d.key}</span>
                          </div>
                          <span className="text-[11px] font-medium text-ink-secondary">Download</span>
                        </div>
                      ))}
                    </div>
                  );
                })}

                {summary.totalDifferences === 0 && (
                  <div className="text-center py-6 text-ink-muted">
                    <CheckCircle2 className="h-6 w-6 text-[#15573B] mx-auto mb-2" />
                    <p className="text-xs font-medium text-ink">Device &amp; Cloud are in sync</p>
                    <p className="text-[11px] mt-0.5">No pending uploads, downloads, or conflicts.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Document Attachments Option */}
          <label
            htmlFor="uploadAttachmentsToggle"
            className="p-3 rounded-lg border border-hairline bg-surface-subtle/50 flex items-start gap-2.5 cursor-pointer"
          >
            <input
              type="checkbox"
              id="uploadAttachmentsToggle"
              checked={uploadAttachments}
              onChange={(e) => setUploadAttachments(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-hairline-strong text-cobalt-700 focus:ring-cobalt-700"
            />
            <span className="text-xs text-ink-secondary">
              <strong className="font-medium text-ink block">
                Include FMD / SD File Attachments
              </strong>
              <span className="text-[11px] text-ink-muted block mt-0.5">
                Optional. Uploaded scans and certificates stay stored on this device unless checked.
              </span>
            </span>
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmSyncOpen}
        onClose={() => setConfirmSyncOpen(false)}
        onConfirm={handleApplySync}
        title="Confirm Cloud Synchronization"
        message={`Reconcile ${summary.totalDifferences} record(s) (${summary.pendingUploadCount} uploads, ${summary.pendingDownloadCount} downloads, ${summary.conflictCount} conflicts). Snapshot "${backupDetails?.filename}" is verified.`}
        confirmText="Apply Sync"
        cancelText="Review"
        variant="primary"
        loading={loading}
      />
    </>
  );
}
