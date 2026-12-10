import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BillingModal from './BillingModal';
import BillingDetailModal from './BillingDetailModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { exportBillingExcel } from '../../services/export';

const BILL_STATUS_TABS = ['ALL', 'Passed', 'Under Review', 'Submitted', 'Draft'];

export default function BillingPage() {
  const location = useLocation();
  const {
    billingList,
    addBilling,
    updateBilling,
    deleteBilling,
    workOrders,
    subdivisions,
    financialYears,
    activeFY,
    addToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [billTypeFilter, setBillTypeFilter] = useState('ALL');
  const [subdivisionFilter, setSubdivisionFilter] = useState('ALL');
  const [fyFilter, setFyFilter] = useState(activeFY || 'ALL');
  const [sortBy, setSortBy] = useState('date-desc');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBilling, setEditingBilling] = useState(null);
  const [prefillWoId, setPrefillWoId] = useState('');
  const [viewingBillingId, setViewingBillingId] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const viewingBilling = viewingBillingId
    ? billingList.find((b) => (b.id || b._id) === viewingBillingId) || null
    : null;

  useEffect(() => {
    if (activeFY) {
      setFyFilter(activeFY);
      setCurrentPage(1);
    }
  }, [activeFY]);

  useEffect(() => {
    const targetWoId = location.state?.createForWorkOrderId;
    if (targetWoId && workOrders.length > 0) {
      setEditingBilling(null);
      setPrefillWoId(targetWoId);
      setIsModalOpen(true);
    }
  }, [location.state, workOrders.length]);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const woLookup = new Map();
  workOrders.forEach((wo) => {
    if (wo.id) woLookup.set(wo.id, wo);
    if (wo._id) woLookup.set(wo._id, wo);
  });

  const filteredBills = billingList
    .filter((bill) => {
      const parentWo = woLookup.get(bill.workOrderId);
      const effectiveFy = bill.financialYear || parentWo?.financialYear || '';
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        bill.invoiceNumber?.toLowerCase().includes(q) ||
        (parentWo?.workOrderNumber || bill.workOrderNumber)?.toLowerCase().includes(q) ||
        (parentWo?.contractorName || bill.contractorName)?.toLowerCase().includes(q) ||
        (parentWo?.tenderNumber || bill.tenderNumber)?.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || bill.status === statusFilter;
      const matchesType = billTypeFilter === 'ALL' || (bill.billType || 'RA Bill') === billTypeFilter;
      const matchesSub =
        subdivisionFilter === 'ALL' ||
        bill.subdivisionId === subdivisionFilter ||
        bill.subdivision?._id === subdivisionFilter;
      const matchesFy = fyFilter === 'ALL' || effectiveFy === fyFilter;

      return matchesSearch && matchesStatus && matchesType && matchesSub && matchesFy;
    })
    .sort((a, b) => {
      if (sortBy === 'date-asc') return String(a.invoiceDate || '').localeCompare(String(b.invoiceDate || ''));
      if (sortBy === 'net-desc') return (Number(b.netPayable) || 0) - (Number(a.netPayable) || 0);
      if (sortBy === 'net-asc') return (Number(a.netPayable) || 0) - (Number(b.netPayable) || 0);
      if (sortBy === 'invoice-asc') return String(a.invoiceNumber || '').localeCompare(String(b.invoiceNumber || ''));
      return String(b.invoiceDate || '').localeCompare(String(a.invoiceDate || ''));
    });

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(filteredBills.length / pageSize));
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [filteredBills.length, pageSize, currentPage]);

  const paginatedBills = filteredBills.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Accounting totals across filtered set
  const totalBilledValue = filteredBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
  const totalDeductionsValue = filteredBills.reduce((acc, b) => acc + (Number(b.totalDeductions) || 0), 0);
  const totalNetValue = filteredBills.reduce((acc, b) => acc + (Number(b.netPayable) || 0), 0);

  const withheldPct =
    totalBilledValue > 0 ? Math.min(100, Math.round((totalDeductionsValue / totalBilledValue) * 100)) : 0;
  const netPct = totalBilledValue > 0 ? Math.max(0, 100 - withheldPct) : 0;

  const handleExportExcel = () => {
    if (filteredBills.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No billing records available to export.',
      });
      return;
    }
    exportBillingExcel(filteredBills);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded billing register (${filteredBills.length} records) as .xlsx.`,
    });
  };

  const handleCreateNew = () => {
    if (workOrders.length === 0) {
      addToast({
        type: 'warning',
        title: 'Work Order Required',
        message: 'Create a Work Order before registering a Bill voucher.',
      });
      return;
    }
    setEditingBilling(null);
    setIsModalOpen(true);
  };

  const handleEdit = (bill) => {
    setEditingBilling(bill);
    setIsModalOpen(true);
  };

  const handleSave = (data) => {
    if (editingBilling) {
      updateBilling(editingBilling.id || editingBilling._id, data);
    } else {
      addBilling(data);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      deleteBilling(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const hasActiveFilters =
    searchTerm !== '' ||
    statusFilter !== 'ALL' ||
    billTypeFilter !== 'ALL' ||
    subdivisionFilter !== 'ALL' ||
    fyFilter !== 'ALL' ||
    sortBy !== 'date-desc';

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setBillTypeFilter('ALL');
    setSubdivisionFilter('ALL');
    setFyFilter('ALL');
    setSortBy('date-desc');
    setCurrentPage(1);
  };

  const columns = [
    {
      header: 'Invoice & Date',
      key: 'invoiceNumber',
      render: (val, row) => (
        <div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewingBillingId(row.id || row._id)}
              className="font-semibold text-cobalt-700 hover:text-cobalt-900 font-mono text-[12.5px] hover:underline text-left"
            >
              {val}
            </button>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface-subtle text-ink-secondary border border-hairline">
              {row.billType || 'RA Bill'}
            </span>
          </div>
          <span className="text-[11px] text-ink-muted font-mono tabular-nums block">{formatDate(row.invoiceDate)}</span>
          {(row.dateOfCompletion || row.dateOfHandover) && (
            <span className="text-[10.5px] text-ink-muted font-mono block">
              {row.dateOfCompletion ? `C: ${formatDate(row.dateOfCompletion)}` : ''}
              {row.dateOfCompletion && row.dateOfHandover ? ' · ' : ''}
              {row.dateOfHandover ? `H: ${formatDate(row.dateOfHandover)}` : ''}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Work Order & Contractor',
      key: 'workOrderNumber',
      render: (val, row) => (
        <div className="min-w-0 max-w-[240px]">
          <span className="font-medium text-ink font-mono text-xs block">{val}</span>
          <span className="text-[11px] text-ink-muted truncate block" title={row.contractorName}>
            {row.contractorName}
          </span>
        </div>
      ),
    },
    {
      header: 'Basic & GST',
      key: 'amount',
      align: 'right',
      render: (val, row) => (
        <div className="text-right font-mono tabular-nums">
          <span className="text-xs font-medium text-ink block">{formatCurrency(val)}</span>
          <span className="text-[10.5px] text-ink-muted block">
            +{formatCurrency(row.gstAmount)} ({row.gstRate ?? 18}% GST)
          </span>
        </div>
      ),
    },
    {
      header: 'Gross & Net',
      key: 'netPayable',
      align: 'right',
      render: (val, row) => (
        <div className="text-right font-mono tabular-nums">
          <span className="font-semibold text-[12.5px] text-[#15573B] block">
            {formatCurrency(val)}
          </span>
          <span className="text-[10.5px] text-ink-muted block">
            Gross {formatCurrency(row.totalAmount)} &middot; <span className="text-[#A61B1B]">&minus;{formatCurrency(row.totalDeductions || 0)}</span>
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (val) => <Badge variant={val}>{val}</Badge>,
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => setViewingBillingId(row.id || row._id)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Inspect Scrutiny & Deductions"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Edit Bill"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTargetId(row.id || row._id)}
            className="p-1.5 rounded text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0] transition-colors"
            title="Delete Bill"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tableToolbar = (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1">
        {BILL_STATUS_TABS.map((status) => {
          const active = statusFilter === status;
          const count =
            status === 'ALL'
              ? billingList.length
              : billingList.filter((b) => b.status === status).length;
          return (
            <button
              key={status}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded text-xs transition-colors ${
                active ? 'bg-ink text-white font-medium' : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              {status === 'ALL' ? 'All' : status}{' '}
              <span className={`font-mono text-[10.5px] ml-0.5 ${active ? 'text-white/75' : 'text-ink-muted'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1 sm:w-60">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
          <input
            type="text"
            placeholder="Search invoice #, WO#, contractor..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
          />
        </div>

        <select
          value={billTypeFilter}
          onChange={(e) => {
            setBillTypeFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Filter by bill type"
        >
          <option value="ALL">All Bill Types</option>
          <option value="RA Bill">RA Bills</option>
          <option value="Final Bill">Final Bills</option>
        </select>

        <select
          value={subdivisionFilter}
          onChange={(e) => {
            setSubdivisionFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Filter by subdivision"
        >
          <option value="ALL">All Subdivisions</option>
          {subdivisions.map((s) => (
            <option key={s.id || s._id} value={s.id || s._id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={fyFilter}
          onChange={(e) => {
            setFyFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Filter by financial year"
        >
          <option value="ALL">All Years</option>
          {financialYears.map((fy) => (
            <option key={fy.id || fy._id} value={fy.label}>
              FY {fy.label}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setCurrentPage(1);
          }}
          className="px-2.5 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface text-ink-secondary focus:outline-none focus:border-cobalt-700 cursor-pointer"
          aria-label="Sort billing vouchers"
        >
          <option value="date-desc">Newest Date</option>
          <option value="date-asc">Oldest Date</option>
          <option value="net-desc">Highest Net Payable</option>
          <option value="net-asc">Lowest Net Payable</option>
          <option value="invoice-asc">Invoice# A-Z</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-medium text-cobalt-700 hover:underline px-1.5 whitespace-nowrap"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
            Billing &amp; Disbursements
          </h1>
          <p className="text-[13px] text-ink-secondary mt-1">
            Running account vouchers, configurable GST computation, statutory withholdings, and net payable scrutiny.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={handleExportExcel}>
            Export .xlsx
          </Button>
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => setIsReportModalOpen(true)}>
            Print Register
          </Button>
          <Button size="sm" icon={Plus} onClick={handleCreateNew}>
            Create Bill Voucher
          </Button>
        </div>
      </div>

      {/* Accounting Waterfall Bar (Gross - Deductions = Net Payable) */}
      <div className="bg-surface rounded-lg border border-hairline shadow-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-4">
          <div className="md:col-span-3">
            <span className="text-xs font-medium text-ink-muted block">Gross Billed (incl. GST)</span>
            <span className="font-mono text-xl font-semibold tabular-nums text-ink mt-1 block">
              {formatCurrency(totalBilledValue)}
            </span>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center text-ink-muted font-mono text-lg select-none">
            &minus;
          </div>

          <div className="md:col-span-3">
            <span className="text-xs font-medium text-ink-muted block">Statutory Withheld</span>
            <span className="font-mono text-xl font-semibold tabular-nums text-[#A61B1B] mt-1 block">
              {formatCurrency(totalDeductionsValue)}
            </span>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center text-ink-muted font-mono text-lg select-none">
            =
          </div>

          <div className="md:col-span-3 md:text-right">
            <span className="text-xs font-medium text-ink-muted block">Net Payable Disbursable</span>
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#15573B] mt-0.5 block">
              {formatCurrency(totalNetValue)}
            </span>
          </div>
        </div>

        {/* Proportional Net vs Retention Ratio Bar */}
        <div className="pt-3 border-t border-hairline space-y-1.5">
          <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden flex">
            <div className="bg-[#15573B] transition-all duration-300" style={{ width: `${netPct}%` }} />
            <div className="bg-[#A61B1B] transition-all duration-300" style={{ width: `${withheldPct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-ink-muted font-mono tabular-nums">
            <span>Net disbursement ratio: {netPct}%</span>
            <span>Withheld ratio: {withheldPct}% &middot; {filteredBills.length} voucher(s)</span>
          </div>
        </div>
      </div>

      {/* Unified Billing Ledger */}
      <DataTable
        toolbar={tableToolbar}
        columns={columns}
        data={paginatedBills}
        currentPage={currentPage}
        totalItems={filteredBills.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        emptyTitle="No Billing Vouchers Found"
        emptyDescription="No running account bills matched the current filters. Create a bill voucher to begin scrutiny."
        emptyActionLabel="Create Bill Voucher"
        onEmptyAction={handleCreateNew}
      />

      <BillingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPrefillWoId('');
        }}
        onSave={handleSave}
        editingBilling={editingBilling}
        initialWorkOrderId={prefillWoId}
      />

      <BillingDetailModal
        isOpen={Boolean(viewingBilling)}
        onClose={() => setViewingBillingId(null)}
        billing={viewingBilling}
        onEdit={handleEdit}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Running Account Billing & Tax Scrutiny Register Report"
        subtitle="Commercial Project & Billing Operations"
        reportType="billing"
        data={filteredBills}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Bill Voucher?"
        message="Are you sure you want to delete this billing voucher from the local ledger?"
        confirmText="Delete Voucher"
      />
    </div>
  );
}
