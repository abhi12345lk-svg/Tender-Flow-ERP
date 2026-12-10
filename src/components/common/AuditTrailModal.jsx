import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import { auditService } from '../../services/audit/auditService';
import { RefreshCw, Download, Clock, User } from 'lucide-react';

export default function AuditTrailModal({ isOpen, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterEntity, setFilterEntity] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const allLogs = await auditService.getAuditLogs(100);
      setLogs(allLogs);
    } catch (err) {
      console.warn('Failed to load audit logs:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
    }
  }, [isOpen]);

  const filteredLogs = logs.filter((log) => {
    if (filterEntity !== 'all' && log.entity !== filterEntity) return false;
    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();
    return (
      log.entity?.toLowerCase().includes(term) ||
      log.operation?.toLowerCase().includes(term) ||
      log.actor?.toLowerCase().includes(term) ||
      log.details?.toLowerCase().includes(term) ||
      log.entityId?.toLowerCase().includes(term)
    );
  });

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `TenderFlow_AuditTrail_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Activity History"
      subtitle="Chronological log of all created, updated, deleted, and restored records"
      size="xl"
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <span className="text-[11px] font-mono text-ink-muted">
            {logs.length} event(s) recorded
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
              Close
            </Button>
            <Button
              variant="outline"
              icon={Download}
              onClick={handleExportJson}
              disabled={logs.length === 0}
              className="w-full sm:w-auto"
            >
              Export Log
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-hairline">
          <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              placeholder="Filter by action, actor, ID, or details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700 flex-1"
            />
            <select
              value={filterEntity}
              onChange={(e) => setFilterEntity(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700 cursor-pointer"
            >
              <option value="all">All Modules ({logs.length})</option>
              <option value="financialYears">Financial Years</option>
              <option value="subdivisions">Subdivisions</option>
              <option value="workOrders">Work Orders</option>
              <option value="agreements">Agreements</option>
              <option value="billing">Billing Records</option>
              <option value="fmdSd">FMD / SD Security</option>
              <option value="database">Backup &amp; Restore</option>
            </select>
            {(searchTerm || filterEntity !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterEntity('all');
                }}
                className="text-xs font-medium text-cobalt-700 hover:underline px-1.5 whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>

          <Button
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            onClick={loadLogs}
            disabled={loading}
            className="shrink-0"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        <div className="border border-hairline rounded-lg divide-y divide-hairline max-h-[440px] overflow-y-auto bg-surface">
          {filteredLogs.map((entry) => {
            const isFailed = entry.status === 'FAILED';
            const opClass = isFailed
              ? 'text-[#A61B1B] bg-[#FDF0F0]'
              : entry.operation === 'DELETE'
              ? 'text-[#A61B1B] bg-[#FDF0F0]'
              : entry.operation === 'CREATE'
              ? 'text-[#15573B] bg-[#ECF6F0]'
              : entry.operation === 'RESTORE'
              ? 'text-[#4C397A] bg-[#F4F2FA]'
              : 'text-cobalt-700 bg-cobalt-50';

            return (
              <div key={entry.id} className={`p-3.5 text-xs ${isFailed ? 'bg-[#FDF7F7]' : ''}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold font-mono ${opClass}`}>
                      {entry.operation}
                    </span>
                    <span className="font-medium text-ink">{entry.entity}</span>
                    <span className="text-ink-muted font-mono text-[11px]">{entry.entityId}</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {entry.actor || 'Workspace User'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="h-3 w-3" />
                      {new Date(entry.timestamp).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                <p className="mt-1.5 text-ink-secondary">{entry.details}</p>

                {Array.isArray(entry.changedFields) && entry.changedFields.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-1 font-mono text-[10.5px]">
                    {entry.changedFields.map((cf, idx) => (
                      <div key={idx} className="truncate text-ink-muted">
                        <span className="text-ink-secondary">{cf.field}:</span>{' '}
                        <span>{cf.from ?? 'null'}</span> &rarr;{' '}
                        <span className="text-ink font-medium">{cf.to}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {filteredLogs.length === 0 && !loading && (
            <div className="p-8 text-center text-xs text-ink-muted">
              No audit events matched your filter.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
