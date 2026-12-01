import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  CalendarRange,
  Building2,
  FileSpreadsheet,
  FileSignature,
  Receipt,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Cloud,
  CheckCircle2,
  Download,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { summarizeFmdExpiries } from '../../services/fmd/fmdExpiryService';
import { exportWorkOrdersExcel, exportBillingExcel } from '../../services/export';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import WorkOrderModal from '../work-orders/WorkOrderModal';
import WorkOrderDetailModal from '../work-orders/WorkOrderDetailModal';
import BillingModal from '../billing/BillingModal';

export default function DashboardPage() {
  const {
    financialYears,
    activeFY,
    subdivisions,
    workOrders,
    agreements,
    billingList,
    fmdList,
    addWorkOrder,
    updateWorkOrder,
    addBilling,
    isBackendConnected,
    openSyncModal,
    addToast,
  } = useApp();

  const [scopeMode, setScopeMode] = useState('ALL'); // 'ACTIVE_FY' | 'ALL'
  const [unitFilter, setUnitFilter] = useState('ALL');

  const [isWoModalOpen, setIsWoModalOpen] = useState(false);
  const [editingWo, setEditingWo] = useState(null);
  const [viewingWo, setViewingWo] = useState(null);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);

  const scopedWOs = useMemo(() => {
    return workOrders.filter((wo) => {
      const matchFy = scopeMode === 'ALL' || wo.financialYear === activeFY;
      const matchUnit =
        unitFilter === 'ALL' ||
        wo.subdivisionId === unitFilter ||
        wo.subdivision?._id === unitFilter;
      return matchFy && matchUnit;
    });
  }, [workOrders, scopeMode, activeFY, unitFilter]);

  const scopedWoIds = useMemo(
    () => new Set(scopedWOs.map((w) => w.id || w._id).filter(Boolean)),
    [scopedWOs]
  );
  const scopedWoNumbers = useMemo(
    () => new Set(scopedWOs.map((w) => w.workOrderNumber).filter(Boolean)),
    [scopedWOs]
  );

  const belongsToScopedWos = (record) => {
    if (scopeMode === 'ALL' && unitFilter === 'ALL') return true;
    const refId = record.workOrderId || record.workOrder;
    return (
      (refId && scopedWoIds.has(refId)) ||
      (record.workOrderNumber && scopedWoNumbers.has(record.workOrderNumber))
    );
  };

  const scopedAgreements = useMemo(
    () => agreements.filter(belongsToScopedWos),
    [agreements, scopeMode, unitFilter, scopedWoIds, scopedWoNumbers]
  );
  const scopedBills = useMemo(
    () => billingList.filter(belongsToScopedWos),
    [billingList, scopeMode, unitFilter, scopedWoIds, scopedWoNumbers]
  );
  const scopedFmd = useMemo(
    () => fmdList.filter(belongsToScopedWos),
    [fmdList, scopeMode, unitFilter, scopedWoIds, scopedWoNumbers]
  );

  // Real financial aggregations
  const totalSanctioned = scopedWOs.reduce((s, w) => s + (Number(w.workOrderAmount) || 0), 0);
  const totalBilledGross = scopedBills.reduce(
    (s, b) => s + (Number(b.totalAmount) || Number(b.amount) || 0),
    0
  );
  const totalGstBilled = scopedBills.reduce((s, b) => s + (Number(b.gstAmount) || 0), 0);
  const totalDeductions = scopedBills.reduce((s, b) => s + (Number(b.totalDeductions) || 0), 0);
  const totalNetDisbursed = scopedBills.reduce((s, b) => s + (Number(b.netPayable) || 0), 0);

  const realizationPct =
    totalSanctioned > 0 ? Math.min(100, Math.round((totalBilledGross / totalSanctioned) * 100)) : 0;

  const activeSecurityHeld = scopedFmd
    .filter((f) => f.fmdStatus !== 'Released' && f.fmdStatus !== 'Forfeited')
    .reduce((s, f) => s + (Number(f.sdAmount) || 0) + (Number(f.emdAmount) || 0), 0);

  const fmdExpirySummary = useMemo(() => summarizeFmdExpiries(scopedFmd), [scopedFmd]);
  const pendingBills = useMemo(
    () => scopedBills.filter((b) => b.status !== 'Passed'),
    [scopedBills]
  );
  const draftAgreements = useMemo(
    () => scopedAgreements.filter((a) => a.status === 'Draft'),
    [scopedAgreements]
  );

  const activeWoCount = scopedWOs.filter(
    (w) => w.status === 'Issued' || w.status === 'In Progress'
  ).length;
  const completedWoCount = scopedWOs.filter((w) => w.status === 'Completed').length;

  // Compute linked counts & billed amounts per Work Order
  const woRowsWithLinks = useMemo(() => {
    return scopedWOs.slice(0, 8).map((wo) => {
      const id = wo.id || wo._id;
      const num = wo.workOrderNumber;
      const linkedAgr = agreements.filter(
        (a) => (id && a.workOrderId === id) || (num && a.workOrderNumber === num)
      ).length;
      const linkedBillsList = billingList.filter(
        (b) => (id && b.workOrderId === id) || (num && b.workOrderNumber === num)
      );
      const linkedFmdCount = fmdList.filter(
        (f) =>
          (id && f.workOrderId === id) ||
          (num && f.workOrderNumber === num) ||
          (wo.tenderNumber && f.tenderNumber === wo.tenderNumber)
      ).length;
      const billedTotal = linkedBillsList.reduce(
        (sum, b) => sum + (Number(b.totalAmount) || Number(b.amount) || 0),
        0
      );
      const woAmt = Number(wo.workOrderAmount) || 0;
      const progress = woAmt > 0 ? Math.min(100, Math.round((billedTotal / woAmt) * 100)) : 0;

      return {
        wo,
        linkedAgr,
        linkedBills: linkedBillsList.length,
        linkedFmdCount,
        billedTotal,
        progress,
      };
    });
  }, [scopedWOs, agreements, billingList, fmdList]);

  // Unit allocation summary
  const unitAllocations = useMemo(() => {
    return subdivisions.map((sub) => {
      const sId = sub.id || sub._id;
      const wos = workOrders.filter(
        (w) =>
          (scopeMode === 'ALL' || w.financialYear === activeFY) &&
          (w.subdivisionId === sId || w.subdivision?._id === sId)
      );
      const sanctioned = wos.reduce((acc, w) => acc + (Number(w.workOrderAmount) || 0), 0);
      return { sub, woCount: wos.length, sanctioned };
    });
  }, [subdivisions, workOrders, scopeMode, activeFY]);

  const handleSaveWo = (data) => {
    if (editingWo) {
      updateWorkOrder(editingWo.id || editingWo._id, data);
      setEditingWo(null);
    } else {
      addWorkOrder(data);
    }
  };

  const handleCreateBill = () => {
    if (workOrders.length === 0) {
      addToast({
        type: 'warning',
        title: 'Work Order Required',
        message: 'Create a Work Order first before recording contractor billing.',
      });
      setEditingWo(null);
      setIsWoModalOpen(true);
      return;
    }
    setIsBillModalOpen(true);
  };

  const handleQuickExportWos = () => {
    if (scopedWOs.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Work Orders',
        message: 'No work orders match the active filter to export.',
      });
      return;
    }
    exportWorkOrdersExcel(scopedWOs, { activeFY });
    addToast({
      type: 'success',
      title: 'Work Orders Exported',
      message: `Exported ${scopedWOs.length} record(s) to .xlsx.`,
    });
  };

  const handleQuickExportBills = () => {
    if (scopedBills.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Billing Records',
        message: 'No billing vouchers match the active filter to export.',
      });
      return;
    }
    exportBillingExcel(scopedBills);
    addToast({
      type: 'success',
      title: 'Billing Register Exported',
      message: `Exported ${scopedBills.length} voucher(s) to .xlsx.`,
    });
  };

  const WORKFLOW_STAGES = [
    {
      step: '01',
      title: 'Financial Years',
      count: financialYears.length,
      sub: `Active: ${activeFY}`,
      to: '/financial-year',
      icon: CalendarRange,
    },
    {
      step: '02',
      title: 'Business Units',
      count: subdivisions.length,
      sub: `${subdivisions.filter((s) => s.status !== 'Inactive').length} active`,
      to: '/subdivisions',
      icon: Building2,
    },
    {
      step: '03',
      title: 'Work Orders',
      count: scopedWOs.length,
      sub: `${activeWoCount} in progress`,
      to: '/work-orders',
      icon: FileSpreadsheet,
      primary: true,
    },
    {
      step: '04',
      title: 'Agreements',
      count: scopedAgreements.length,
      sub: `${draftAgreements.length} draft`,
      to: '/agreements',
      icon: FileSignature,
    },
    {
      step: '05',
      title: 'Contractor Billing',
      count: scopedBills.length,
      sub: `${pendingBills.length} open`,
      to: '/billing',
      icon: Receipt,
    },
    {
      step: '06',
      title: 'FMD / SD Custody',
      count: scopedFmd.length,
      sub: fmdExpirySummary.urgentCount > 0 ? `${fmdExpirySummary.urgentCount} expiring` : 'Monitored',
      to: '/fmd-sd',
      icon: ShieldCheck,
      alert: fmdExpirySummary.urgentCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-ink">
              Operations &amp; Contract Overview
            </h1>
            <span className="font-mono text-[11px] font-medium text-cobalt-700 bg-cobalt-50 border border-cobalt-200 px-2 py-0.5 rounded">
              FY {activeFY}
            </span>
          </div>
          <p className="text-[13px] text-ink-secondary mt-1">
            Live portfolio summary across work orders, contracts, contractor billing, and security custody records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Scope Selector */}
          <div className="inline-flex rounded-md border border-hairline-strong bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScopeMode('ALL')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                scopeMode === 'ALL'
                  ? 'bg-navy-900 text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              All Years
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('ACTIVE_FY')}
              className={`px-2.5 py-1 rounded font-medium font-mono transition-colors ${
                scopeMode === 'ACTIVE_FY'
                  ? 'bg-navy-900 text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              FY {activeFY}
            </button>
          </div>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter dashboard by Business Unit"
            className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink focus:outline-none focus:border-cobalt-600 cursor-pointer"
          >
            <option value="ALL">All Business Units</option>
            {subdivisions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code ? `${s.code} — ${s.name}` : s.name}
              </option>
            ))}
          </select>

          <Button variant="secondary" size="sm" icon={Receipt} onClick={handleCreateBill}>
            New Bill
          </Button>
          <Button
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingWo(null);
              setIsWoModalOpen(true);
            }}
          >
            New Work Order
          </Button>
        </div>
      </div>

      {/* End-to-End Business Workflow Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {WORKFLOW_STAGES.map((stage) => {
          const Icon = stage.icon;
          return (
            <Link
              key={stage.to}
              to={stage.to}
              className={`group rounded-lg border bg-surface p-3.5 transition-all duration-150 hover:border-cobalt-300 hover:shadow-card ${
                stage.primary
                  ? 'border-cobalt-200 ring-1 ring-cobalt-100'
                  : stage.alert
                  ? 'border-amber-300'
                  : 'border-hairline'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold text-ink-faint">
                  {stage.step}
                </span>
                <Icon
                  className={`h-3.5 w-3.5 ${
                    stage.alert
                      ? 'text-amber-600'
                      : stage.primary
                      ? 'text-cobalt-600'
                      : 'text-ink-muted group-hover:text-cobalt-600'
                  } transition-colors`}
                />
              </div>
              <div className="mt-2 font-mono text-xl font-semibold tabular-nums text-ink">
                {stage.count}
              </div>
              <div className="mt-0.5 text-xs font-medium text-ink truncate">{stage.title}</div>
              <div
                className={`mt-0.5 text-[11px] truncate ${
                  stage.alert ? 'text-amber-700 font-medium' : 'text-ink-muted'
                }`}
              >
                {stage.sub}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Portfolio Financial Position Strip */}
      <div className="bg-surface rounded-lg border border-hairline shadow-card grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-cobalt-600" />
              Total Sanctioned Contract Value
            </span>
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {realizationPct}% billed
            </span>
          </div>

          <div>
            <div className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
              {formatCurrency(totalSanctioned)}
            </div>
            <p className="text-[11px] text-ink-muted mt-1">
              Across {scopedWOs.length} work order(s) ({activeWoCount} active &middot; {completedWoCount} completed)
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-surface-hover overflow-hidden">
              <div
                className="h-full rounded-full bg-cobalt-600 transition-all duration-300"
                style={{ width: `${realizationPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-muted">
              <span>Billed: {formatCurrency(totalBilledGross)}</span>
              <span>
                Remaining: {formatCurrency(Math.max(0, totalSanctioned - totalBilledGross))}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Gross Billed (Incl. GST)</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-ink">
                {formatCurrency(totalBilledGross)}
              </div>
              <span className="text-[11px] text-ink-muted font-mono">
                GST: {formatCurrency(totalGstBilled)}
              </span>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Net Disbursed &amp; Retentions</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-emerald-700">
                {formatCurrency(totalNetDisbursed)}
              </div>
              <span className="text-[11px] text-ink-muted font-mono">
                Deductions: {formatCurrency(totalDeductions)}
              </span>
            </div>
          </div>

          <div className="p-5 flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Active Security Custody</span>
            <div>
              <div className="font-mono text-xl font-semibold tabular-nums text-cobalt-700">
                {formatCurrency(activeSecurityHeld)}
              </div>
              <span className="text-[11px] text-ink-muted">
                Retained SD + EMD instruments
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Central Parent Entity: Work Orders Ledger */}
        <div className="lg:col-span-7 bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Work Orders Portfolio</h2>
              <p className="text-[11.5px] text-ink-muted">
                Select any work order to inspect linked agreements, billing vouchers, and custody records.
              </p>
            </div>
            <Link
              to="/work-orders"
              className="text-xs font-medium text-cobalt-600 hover:text-cobalt-800 inline-flex items-center gap-1 shrink-0"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {woRowsWithLinks.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <FileSpreadsheet className="h-8 w-8 text-ink-faint mx-auto" />
              <div>
                <h3 className="text-sm font-semibold text-ink">No Work Orders Yet</h3>
                <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
                  Start your commercial workflow by creating a Work Order under the active financial year and business unit.
                </p>
              </div>
              <Button
                size="sm"
                icon={Plus}
                onClick={() => {
                  setEditingWo(null);
                  setIsWoModalOpen(true);
                }}
              >
                Create First Work Order
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {woRowsWithLinks.map(({ wo, linkedAgr, linkedBills, linkedFmdCount, billedTotal, progress }) => (
                <button
                  key={wo.id || wo._id}
                  type="button"
                  onClick={() => setViewingWo(wo)}
                  className="w-full text-left px-5 py-3.5 hover:bg-surface-hover transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cobalt-700">
                        {wo.workOrderNumber}
                      </span>
                      <Badge variant={wo.status} size="sm">
                        {wo.status}
                      </Badge>
                      <span className="text-[11px] font-mono text-ink-muted">
                        FY {wo.financialYear}
                      </span>
                    </div>
                    <div className="text-[13px] font-medium text-ink truncate">
                      {wo.title || 'Project Work Order'}
                    </div>
                    <div className="text-[11px] text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>{wo.contractorName || 'Contractor'}</span>
                      <span>&middot;</span>
                      <span>{wo.subdivisionName || 'General Unit'}</span>
                      <span>&middot;</span>
                      <span className="font-mono">
                        {linkedAgr} Agr &middot; {linkedBills} Bill &middot; {linkedFmdCount} FMD
                      </span>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0 space-y-1 sm:min-w-[140px]">
                    <div className="font-mono text-[13px] font-semibold tabular-nums text-ink">
                      {formatCurrency(wo.workOrderAmount)}
                    </div>
                    <div className="flex items-center sm:justify-end gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-surface-hover overflow-hidden">
                        <div
                          className="h-full bg-cobalt-600 rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10.5px] text-ink-muted tabular-nums">
                        {progress}% billed ({formatCurrency(billedTotal)})
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Action Queues, Units & Exports */}
        <div className="lg:col-span-5 space-y-5">
          {/* Action & Expiry Queue */}
          <div className="bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Operational Attention Queue</h2>
              <span className="text-[11px] font-mono text-ink-muted">Live Status</span>
            </div>

            <div className="divide-y divide-hairline text-xs">
              {fmdExpirySummary.urgentCount > 0 ? (
                <Link
                  to="/fmd-sd"
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-ink">
                        {fmdExpirySummary.urgentCount} Security Instrument Alert(s)
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {fmdExpirySummary.expiredCount} expired &middot; {fmdExpirySummary.expiringSoonCount} expiring within 30 days
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                </Link>
              ) : (
                <div className="px-5 py-3 flex items-center gap-2.5 text-ink-secondary">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>No expired or expiring FMD/SD instruments within 30 days.</span>
                </div>
              )}

              {pendingBills.length > 0 ? (
                <Link
                  to="/billing"
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-cobalt-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-ink">
                        {pendingBills.length} Bill Voucher(s) Awaiting Approval
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        Latest: {pendingBills[0]?.invoiceNumber} ({formatDate(pendingBills[0]?.invoiceDate)})
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                </Link>
              ) : (
                <div className="px-5 py-3 flex items-center gap-2.5 text-ink-secondary">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>No pending contractor billing vouchers in review queue.</span>
                </div>
              )}

              <button
                type="button"
                onClick={openSyncModal}
                className="w-full text-left px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <Cloud
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      isBackendConnected ? 'text-emerald-600' : 'text-ink-muted'
                    }`}
                  />
                  <div>
                    <div className="font-semibold text-ink">
                      {isBackendConnected ? 'Cloud Sync Connected' : 'Working Offline'}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      Open sync console to review changes or manage backups
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              </button>
            </div>
          </div>

          {/* Business Units Breakdown */}
          <div className="bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Business Units / Subdivisions</h2>
              <Link
                to="/subdivisions"
                className="text-xs font-medium text-cobalt-600 hover:text-cobalt-800"
              >
                Manage
              </Link>
            </div>

            {unitAllocations.length === 0 ? (
              <p className="px-5 py-6 text-xs text-ink-muted text-center">
                No subdivisions / business units configured.
              </p>
            ) : (
              <div className="divide-y divide-hairline text-xs">
                {unitAllocations.map(({ sub, woCount, sanctioned }) => (
                  <Link
                    key={sub.id}
                    to="/subdivisions"
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">{sub.name}</div>
                      <div className="text-[11px] font-mono text-ink-muted">
                        {sub.code || 'UNIT'} &middot; {woCount} work order(s)
                      </div>
                    </div>
                    <div className="font-mono font-semibold tabular-nums text-ink shrink-0">
                      {formatCurrency(sanctioned)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Exports Strip */}
          <div className="bg-surface rounded-lg border border-hairline shadow-card p-4 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-xs font-semibold text-ink">Excel Register Exports</h3>
              <p className="text-[11px] text-ink-muted">Download live spreadsheets from your saved workspace records</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" icon={Download} onClick={handleQuickExportWos}>
                Orders .xlsx
              </Button>
              <Button variant="secondary" size="sm" icon={Download} onClick={handleQuickExportBills}>
                Billing .xlsx
              </Button>
            </div>
          </div>
        </div>
      </div>

      <WorkOrderModal
        isOpen={isWoModalOpen}
        onClose={() => setIsWoModalOpen(false)}
        onSave={handleSaveWo}
        editingWorkOrder={editingWo}
      />

      <WorkOrderDetailModal
        isOpen={Boolean(viewingWo)}
        onClose={() => setViewingWo(null)}
        workOrder={viewingWo}
        onEdit={(wo) => {
          setEditingWo(wo);
          setIsWoModalOpen(true);
        }}
      />

      <BillingModal
        isOpen={isBillModalOpen}
        onClose={() => setIsBillModalOpen(false)}
        onSave={addBilling}
        editingBilling={null}
      />
    </div>
  );
}
