import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Printer, FileSpreadsheet, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import SubdivisionModal from './SubdivisionModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { exportSubdivisionsExcel } from '../../services/export';

export default function SubdivisionsPage() {
  const {
    subdivisions,
    addSubdivision,
    updateSubdivision,
    deleteSubdivision,
    workOrders,
    billingList,
    addToast,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [selectedSubdivisionId, setSelectedSubdivisionId] = useState(subdivisions[0]?.id || 'ALL');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const inspectedSub =
    subdivisions.find((s) => s.id === selectedSubdivisionId || s._id === selectedSubdivisionId) ||
    subdivisions[0] ||
    null;

  const inspectedId = inspectedSub?.id || inspectedSub?._id;
  const linkedWOs = inspectedId
    ? workOrders.filter((w) => w.subdivisionId === inspectedId || w.subdivision?._id === inspectedId)
    : [];
  const linkedBills = inspectedId
    ? billingList.filter((b) => b.subdivisionId === inspectedId || b.subdivision?._id === inspectedId)
    : [];
  const inspectedSanctionedTotal = linkedWOs.reduce((sum, w) => sum + (Number(w.workOrderAmount) || 0), 0);

  const handleExportExcel = () => {
    if (subdivisions.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No subdivision records available to export.',
      });
      return;
    }
    exportSubdivisionsExcel(subdivisions, workOrders);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded subdivisions register (${subdivisions.length} records) as .xlsx.`,
    });
  };

  const handleCreateNew = () => {
    setEditingSub(null);
    setIsModalOpen(true);
  };

  const handleEdit = (sub) => {
    setEditingSub(sub);
    setIsModalOpen(true);
  };

  const handleSave = (data) => {
    if (editingSub) {
      updateSubdivision(editingSub.id, data);
    } else {
      addSubdivision(data);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      const associatedWOs = workOrders.filter(
        (w) => w.subdivisionId === deleteTargetId || w.subdivision?._id === deleteTargetId
      );
      if (associatedWOs.length > 0) {
        addToast({
          type: 'error',
          title: 'Cannot Delete Subdivision',
          message: `Action blocked: ${associatedWOs.length} Work Order(s) are assigned to this subdivision.`,
        });
        setDeleteTargetId(null);
        return;
      }
      deleteSubdivision(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const columns = [
    {
      header: 'Subdivision',
      key: 'name',
      render: (val, row) => (
        <div>
          <span className="font-semibold text-ink text-[12.5px] block">{val}</span>
          <span className="text-[11px] text-ink-muted font-mono">Code: {row.code || 'N/A'}</span>
        </div>
      ),
    },
    {
      header: 'In-Charge',
      key: 'inCharge',
      render: (val) => <span className="text-xs text-ink-secondary">{val || 'Unit Lead'}</span>,
    },
    {
      header: 'Works',
      key: 'associatedWorkOrders',
      align: 'right',
      render: (_, row) => {
        const count = workOrders.filter((w) => w.subdivisionId === row.id).length;
        return <span className="font-mono text-xs font-medium tabular-nums text-ink">{count}</span>;
      },
    },
    {
      header: 'Bills',
      key: 'associatedBilling',
      align: 'right',
      render: (_, row) => {
        const count = billingList.filter((b) => b.subdivisionId === row.id).length;
        return <span className="font-mono text-xs font-medium tabular-nums text-ink">{count}</span>;
      },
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
        <div
          className="flex items-center justify-end gap-0.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Edit Subdivision"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTargetId(row.id)}
            className="p-1.5 rounded text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0] transition-colors"
            title="Delete Subdivision"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tableToolbar = (
    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
      <span>Click any row to inspect linked work orders and billing allocations</span>
      <span className="font-mono tabular-nums text-ink">{subdivisions.length} unit(s)</span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
            Business Units &amp; Subdivisions
          </h1>
          <p className="text-[13px] text-ink-secondary mt-1">
            Operating business units and regional divisions routed across Work Orders and Contractor Billing.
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
            Add Business Unit
          </Button>
        </div>
      </div>

      {/* Asymmetric 7/5 Directory + Live Allocation Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <DataTable
            toolbar={tableToolbar}
            columns={columns}
            data={subdivisions}
            selectedRowId={inspectedId}
            onRowClick={(row) => setSelectedSubdivisionId(row.id || row._id)}
            emptyTitle="No Subdivisions Configured"
            emptyDescription="Add a subdivision to route work orders and contractor billing."
            emptyActionLabel="Add Subdivision"
            onEmptyAction={handleCreateNew}
          />
        </div>

        {/* Right: Live Division Allocation Inspector */}
        <aside className="lg:col-span-5 bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
          {inspectedSub ? (
            <>
              <div className="p-5 border-b border-hairline space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-medium text-cobalt-700">
                      {inspectedSub.code || 'UNIT'}
                    </span>
                    <h2 className="text-[15px] font-semibold text-ink leading-snug mt-0.5">
                      {inspectedSub.name}
                    </h2>
                  </div>
                  <Badge variant={inspectedSub.status}>{inspectedSub.status}</Badge>
                </div>

                <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-hairline text-xs">
                  <div>
                    <dt className="text-[11px] text-ink-muted">In-Charge</dt>
                    <dd className="font-medium text-ink mt-0.5">{inspectedSub.inCharge || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-ink-muted">Location</dt>
                    <dd className="font-medium text-ink mt-0.5">{inspectedSub.location || 'Division Area'}</dd>
                  </div>
                </dl>
              </div>

              <div className="px-5 py-3.5 bg-surface-subtle/60 border-b border-hairline flex items-baseline justify-between">
                <span className="text-xs text-ink-muted">Sanctioned Volume</span>
                <span className="font-mono text-base font-semibold tabular-nums text-ink">
                  {formatCurrency(inspectedSanctionedTotal)}
                </span>
              </div>

              <div className="p-5 space-y-5 text-xs">
                {/* Linked Work Orders */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      Linked Work Orders
                    </h3>
                    <span className="font-mono text-[11px] text-ink-muted">{linkedWOs.length}</span>
                  </div>
                  {linkedWOs.length > 0 ? (
                    <ul className="border border-hairline rounded-md divide-y divide-hairline">
                      {linkedWOs.map((w) => (
                        <li key={w.id} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-medium text-ink block">{w.workOrderNumber}</span>
                            <span className="text-[11px] text-ink-muted truncate block">{w.title}</span>
                          </div>
                          <span className="font-mono text-[11px] text-ink-secondary shrink-0">
                            {formatCurrency(w.workOrderAmount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">
                      No work orders assigned to this subdivision.
                    </p>
                  )}
                </div>

                {/* Linked Billing Vouchers */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      Billing Vouchers
                    </h3>
                    <span className="font-mono text-[11px] text-ink-muted">{linkedBills.length}</span>
                  </div>
                  {linkedBills.length > 0 ? (
                    <ul className="border border-hairline rounded-md divide-y divide-hairline">
                      {linkedBills.map((b) => (
                        <li key={b.id} className="px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-medium text-ink block">{b.invoiceNumber}</span>
                            <span className="text-[11px] text-ink-muted">WO: {b.workOrderNumber}</span>
                          </div>
                          <span className="font-mono text-[11px] text-[#15573B] font-medium shrink-0">
                            {formatCurrency(b.netPayable ?? b.totalAmount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">
                      No billing vouchers routed through this subdivision.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-ink-muted">
              Add or select a subdivision to inspect linked allocations.
            </div>
          )}
        </aside>
      </div>

      <SubdivisionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        editingSubdivision={editingSub}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Subdivisions Performance & Allocation Summary"
        subtitle="Commercial Project Operations & Division Directory"
        reportType="subdivisions"
        data={subdivisions}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Subdivision?"
        message="Are you sure you want to delete this subdivision? Deletion is blocked if any Work Orders remain linked."
        confirmText="Delete Subdivision"
      />
    </div>
  );
}
