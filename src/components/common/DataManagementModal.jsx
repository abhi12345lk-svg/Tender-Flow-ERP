import React, { useState, useEffect, useRef } from 'react';
import Modal from './Modal';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';
import {
  Database,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function DataManagementModal({ isOpen, onClose }) {
  const { dataService, addToast, refreshLocalData } = useApp();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [restoreAnalysis, setRestoreAnalysis] = useState(null);
  const [pendingBackupPayload, setPendingBackupPayload] = useState(null);
  const [overwriteConfirmOpen, setOverwriteConfirmOpen] = useState(false);
  const fileInputRef = useRef(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const s = await dataService.getStorageStats();
      setStats(s);
    } catch (err) {
      console.warn('Could not load storage stats:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStats();
    }
  }, [isOpen]);

  const handleExportBackup = async () => {
    try {
      setLoading(true);
      const res = await dataService.exportBackupJson();
      addToast({
        type: 'success',
        title: 'Local Backup Exported',
        message: `Saved ${res.filename} (${res.stats.total} total records).`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerImport = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const text = await file.text();
      const parsed = JSON.parse(text);

      const analysis = await dataService.analyzeBackupJson(parsed);
      setRestoreAnalysis(analysis);
      setPendingBackupPayload(parsed);

      addToast({
        type: 'info',
        title: 'Backup Pre-Flight Analyzed',
        message: `Inspected ${analysis.summary.totalIncoming} records (${analysis.summary.totalToAdd} new, ${analysis.summary.totalCollisions} collisions).`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Backup Analysis Failed',
        message: err.message,
      });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExecuteRestore = async (overwriteCollisions) => {
    if (!pendingBackupPayload) return;
    try {
      setLoading(true);
      const res = await dataService.importBackupJson(pendingBackupPayload, { overwriteCollisions });
      addToast({
        type: 'success',
        title: 'Restore Completed',
        message: `Applied: ${res.added} added, ${res.updated} updated, ${res.skipped} skipped.`,
      });
      setRestoreAnalysis(null);
      setPendingBackupPayload(null);
      setOverwriteConfirmOpen(false);

      if (refreshLocalData) {
        await refreshLocalData();
      }
      await fetchStats();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Restore Failed (Rolled Back)',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async () => {
    try {
      setLoading(true);
      if (dataService.resetToBaselineDatasets) {
        await dataService.resetToBaselineDatasets();
      } else if (dataService.resetToDemoDatasets) {
        await dataService.resetToDemoDatasets();
      }
      if (refreshLocalData) {
        await refreshLocalData();
      }
      await fetchStats();
      addToast({
        type: 'info',
        title: 'Default Setup Restored',
        message: 'Workspace reset with starter Financial Years and Business Units.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Operation Failed',
        message: err.message,
      });
    } finally {
      setLoading(false);
      setResetConfirmOpen(false);
    }
  };

  const modules = [
    { name: 'Financial Years', key: 'financialYears', count: stats?.financialYears ?? 0 },
    { name: 'Work Orders', key: 'workOrders', count: stats?.workOrders ?? 0 },
    { name: 'Agreements', key: 'agreements', count: stats?.agreements ?? 0 },
    { name: 'Billing Vouchers', key: 'billing', count: stats?.billing ?? 0 },
    { name: 'Subdivisions', key: 'subdivisions', count: stats?.subdivisions ?? 0 },
    { name: 'FMD / SD Custody', key: 'fmdSd', count: stats?.fmdSd ?? 0 },
  ];

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Backups &amp; Workspace Storage"
        subtitle="Saved records overview, backup downloads, and workspace restoration"
        size="lg"
        footer={
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        }
      >
        <div className="space-y-5">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            className="hidden"
          />

          {/* Storage Overview Strip */}
          <div className="rounded-lg border border-hairline bg-surface-subtle/50 overflow-hidden">
            <div className="px-4 py-3 border-b border-hairline bg-surface flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-cobalt-700 shrink-0" />
                <div>
                  <h4 className="text-[13px] font-semibold text-ink leading-tight">
                    Device Storage
                  </h4>
                  <p className="text-[11px] text-ink-muted">Saved securely on this device &middot; Works offline</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-base font-semibold tabular-nums text-ink block leading-none">
                  {stats?.total ?? 0}
                </span>
                <span className="text-[10.5px] text-ink-muted">total records</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-hairline bg-surface">
              {modules.map((m) => (
                <div key={m.key} className="px-4 py-3 flex items-baseline justify-between gap-2">
                  <span className="text-xs text-ink-secondary truncate">{m.name}</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                    {m.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Portability Actions List */}
          <div className="rounded-lg border border-hairline divide-y divide-hairline bg-surface">
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-[13px] font-medium text-ink">Download Full Backup</h5>
                <p className="text-xs text-ink-muted mt-0.5">
                  Save a copy of all six modules to a portable backup file.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                onClick={handleExportBackup}
                disabled={loading}
                className="shrink-0 w-full sm:w-auto"
              >
                Export Backup
              </Button>
            </div>

            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-[13px] font-medium text-ink">Restore from Backup</h5>
                <p className="text-xs text-ink-muted mt-0.5">
                  Check any TenderFlow backup file for new or matching records before restoring.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={Upload}
                onClick={handleTriggerImport}
                disabled={loading}
                className="shrink-0 w-full sm:w-auto"
              >
                Import Backup
              </Button>
            </div>

            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-[13px] font-medium text-ink">Reset Starter Data</h5>
                <p className="text-xs text-ink-muted mt-0.5">
                  Reset device storage with default Financial Years and Business Units.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                onClick={() => setResetConfirmOpen(true)}
                disabled={loading}
                className="shrink-0 w-full sm:w-auto text-[#804E0D] hover:bg-[#FCF6E8]"
              >
                Reset Starter Data
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset Starter Data?"
        message="This clears current workspace records and restores default Financial Years and Business Units. Export a backup first if you want to keep existing records."
        confirmText="Reset Data"
        cancelText="Cancel"
        variant="warning"
      />

      {restoreAnalysis && (
        <Modal
          isOpen={Boolean(restoreAnalysis)}
          onClose={() => {
            setRestoreAnalysis(null);
            setPendingBackupPayload(null);
          }}
          title="Backup Preview &amp; Check"
          subtitle={`Reviewing ${restoreAnalysis.app || 'Backup File'} before saving changes`}
          size="lg"
          footer={
            <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-2.5">
              <span className="text-[11px] text-ink-muted">
                Safe restore: existing data stays intact unless you choose Overwrite.
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setRestoreAnalysis(null);
                    setPendingBackupPayload(null);
                  }}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleExecuteRestore(false)}
                  disabled={loading || restoreAnalysis.summary.totalToAdd === 0}
                  icon={CheckCircle2}
                >
                  Add New Only ({restoreAnalysis.summary.totalToAdd})
                </Button>
                {restoreAnalysis.summary.totalCollisions > 0 && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setOverwriteConfirmOpen(true)}
                    disabled={loading}
                    icon={AlertTriangle}
                  >
                    Overwrite ({restoreAnalysis.summary.totalCollisions})
                  </Button>
                )}
              </div>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-hairline rounded-lg divide-x divide-y sm:divide-y-0 divide-hairline bg-surface">
              <div className="p-3">
                <span className="text-[11px] text-ink-muted block">Incoming</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-ink">
                  {restoreAnalysis.summary.totalIncoming}
                </span>
              </div>
              <div className="p-3">
                <span className="text-[11px] text-ink-muted block">New Records</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#15573B]">
                  +{restoreAnalysis.summary.totalToAdd}
                </span>
              </div>
              <div className="p-3">
                <span className="text-[11px] text-ink-muted block">Collisions</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#804E0D]">
                  {restoreAnalysis.summary.totalCollisions}
                </span>
              </div>
              <div className="p-3">
                <span className="text-[11px] text-ink-muted block">Identical</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-ink-secondary">
                  {restoreAnalysis.summary.totalIdentical}
                </span>
              </div>
            </div>

            {restoreAnalysis.summary.totalCollisions > 0 && (
              <div className="p-3 rounded-md border border-hairline border-l-[3px] border-l-[#B45309] bg-[#FCF6E8]/60 flex items-start gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 text-[#804E0D] shrink-0 mt-0.5" />
                <div className="text-ink-secondary leading-relaxed">
                  <strong className="text-ink">
                    {restoreAnalysis.summary.totalCollisions} record(s) conflict with existing keys.
                  </strong>{' '}
                  Choose <em>Add New Only</em> to insert non-conflicting entries while keeping existing local records untouched.
                </div>
              </div>
            )}

            <div className="border border-hairline rounded-lg overflow-hidden bg-surface">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-subtle text-ink-secondary border-b border-hairline text-[11px] uppercase tracking-[0.05em]">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Module</th>
                    <th className="px-3 py-2 font-medium text-right">Incoming</th>
                    <th className="px-3 py-2 font-medium text-right">New</th>
                    <th className="px-3 py-2 font-medium text-right">Collisions</th>
                    <th className="px-3 py-2 font-medium text-right">Identical</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {Object.entries(restoreAnalysis.modules).map(([modKey, mod]) => (
                    <tr key={modKey} className="hover:bg-surface-hover">
                      <td className="px-3.5 py-2 font-medium text-ink">{mod.label}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-secondary">
                        {mod.incomingCount}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-[#15573B] font-medium">
                        {mod.toAdd.length > 0 ? `+${mod.toAdd.length}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-[#804E0D] font-medium">
                        {mod.collisions.length > 0 ? mod.collisions.length : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-muted">
                        {mod.identical.length > 0 ? mod.identical.length : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={overwriteConfirmOpen}
        onClose={() => setOverwriteConfirmOpen(false)}
        onConfirm={() => handleExecuteRestore(true)}
        title="Overwrite Matching Records?"
        message={`This will replace ${restoreAnalysis?.summary?.totalCollisions ?? 0} existing record(s) with values from the backup file.`}
        confirmText="Overwrite Records"
        cancelText="Cancel"
        variant="danger"
      />
    </>
  );
}
