import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  Search,
  Printer,
  FileText,
  Download,
  Edit2,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDate, formatCurrency } from '../../utils/formatters';
import DataTable from '../../components/common/DataTable';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import AgreementModal from './AgreementModal';
import AgreementPrintPreviewModal from './AgreementPrintPreviewModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { generateAgreementDocx, exportAgreementsExcel } from '../../services/export';

const TEMPLATE_OPTIONS = [
  { id: 'ALL', label: 'All Contract Forms', sub: 'Complete agreements register' },
  {
    id: 'EPC Turnkey Infrastructure Contract Template',
    label: 'EPC Turnkey',
    sub: 'Engineering, Procurement & Construction',
  },
  {
    id: 'Standard Item Rate Agreement Form',
    label: 'Item Rate Form',
    sub: 'Schedule of Rates contracts',
  },
  {
    id: 'Lump Sum Commercial Contract Agreement',
    label: 'Lump Sum Contract',
    sub: 'Fixed price commercial contracts',
  },
  {
    id: 'Minor Repair & Maintenance Agreement',
    label: 'Maintenance Form',
    sub: 'Periodic repair & SLA agreements',
  },
];

export default function AgreementsPage() {
  const location = useLocation();
  const { agreements, addAgreement, updateAgreement, deleteAgreement, workOrders, addToast } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [templateFilter, setTemplateFilter] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgreement, setEditingAgreement] = useState(null);
  const [prefillWoId, setPrefillWoId] = useState('');
  const [previewAgreement, setPreviewAgreement] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  useEffect(() => {
    const targetWoId = location.state?.createForWorkOrderId;
    if (targetWoId && workOrders.length > 0) {
      setEditingAgreement(null);
      setPrefillWoId(targetWoId);
      setIsModalOpen(true);
    }
  }, [location.state, workOrders.length]);

  const filteredAgreements = agreements.filter((agr) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      agr.agreementNumber?.toLowerCase().includes(q) ||
      agr.workOrderNumber?.toLowerCase().includes(q) ||
      agr.contractorName?.toLowerCase().includes(q) ||
      agr.templateType?.toLowerCase().includes(q);

    const matchesTemplate = templateFilter === 'ALL' || agr.templateType === templateFilter;
    return matchesSearch && matchesTemplate;
  });

  const activeCount = agreements.filter((a) => a.status === 'Active' || a.status === 'Executed').length;
  const totalStampDuty = agreements.reduce((sum, a) => sum + (Number(a.stampDutyAmount) || 0), 0);

  const handleCreateNew = () => {
    if (workOrders.length === 0) {
      addToast({
        type: 'warning',
        title: 'Work Order Required',
        message: 'Create at least one Work Order before drafting an Agreement.',
      });
      return;
    }
    setEditingAgreement(null);
    setIsModalOpen(true);
  };

  const handleEdit = (agr) => {
    setEditingAgreement(agr);
    setIsModalOpen(true);
  };

  const handleSave = (data) => {
    if (editingAgreement) {
      updateAgreement(editingAgreement.id, data);
    } else {
      addAgreement(data);
    }
  };

  const confirmDelete = () => {
    if (deleteTargetId) {
      deleteAgreement(deleteTargetId);
      setDeleteTargetId(null);
    }
  };

  const handleWordExport = async (agr) => {
    try {
      await generateAgreementDocx(agr);
      addToast({
        type: 'success',
        title: 'Word Document Downloaded',
        message: `Generated .docx contract for ${agr.agreementNumber}.`,
      });
    } catch (err) {
      console.warn('Word export failed:', err.message);
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: err.message || 'Could not generate Word document.',
      });
    }
  };

  const handleExportExcel = () => {
    if (filteredAgreements.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No agreement records available to export.',
      });
      return;
    }
    exportAgreementsExcel(filteredAgreements);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded agreements register (${filteredAgreements.length} records) as .xlsx.`,
    });
  };

  const columns = [
    {
      header: 'Agreement No.',
      key: 'agreementNumber',
      render: (val, row) => (
        <div>
          <button
            type="button"
            onClick={() => setPreviewAgreement(row)}
            className="font-semibold text-cobalt-700 hover:text-cobalt-900 font-mono text-[12.5px] hover:underline text-left block"
          >
            {val}
          </button>
          <span className="text-[11px] text-ink-muted font-mono tabular-nums">
            {formatDate(row.agreementDate)}
          </span>
        </div>
      ),
    },
    {
      header: 'Work Order & Contractor',
      key: 'workOrderNumber',
      render: (val, row) => (
        <div className="min-w-0 max-w-[230px]">
          <span className="font-medium text-ink text-[12.5px] block truncate" title={row.contractorName}>
            {row.contractorName}
          </span>
          <span className="text-[11px] text-ink-muted font-mono block">
            {val} &middot; TN: {row.tenderNumber}
          </span>
        </div>
      ),
    },
    {
      header: 'Contract Form',
      key: 'templateType',
      render: (val) => (
        <span className="inline-flex items-start gap-1.5 text-xs text-ink-secondary max-w-[200px]">
          <FileText className="h-3.5 w-3.5 text-ink-muted shrink-0 mt-0.5" />
          <span className="leading-snug line-clamp-2" title={val}>
            {val}
          </span>
        </span>
      ),
    },
    {
      header: 'E-Stamp Duty',
      key: 'stampDutyAmount',
      align: 'right',
      render: (val, row) => (
        <div className="text-right font-mono tabular-nums">
          <span className="text-xs text-ink font-medium">{formatCurrency(val)}</span>
          <span className="text-[10.5px] text-ink-muted block">
            {row.stampDutyNumber || 'No Stamp Ref'}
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
            onClick={() => setPreviewAgreement(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Print Preview / PDF"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleWordExport(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Download Word (.docx)"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleEdit(row)}
            className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
            title="Edit Agreement"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTargetId(row.id)}
            className="p-1.5 rounded text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0] transition-colors"
            title="Delete Agreement"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const tableToolbar = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="relative w-full sm:w-72">
        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
        <input
          type="text"
          placeholder="Search agreement #, work order, contractor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
        />
      </div>

      <div className="flex items-center gap-3 text-xs text-ink-muted">
        <span className="font-mono tabular-nums">
          {filteredAgreements.length} of {agreements.length} shown
        </span>
        {(searchTerm || templateFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setTemplateFilter('ALL');
            }}
            className="text-cobalt-700 hover:underline font-medium"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Asymmetric Editorial Band: Title & Inline Figures (7 cols) + Contract Forms Index (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
                Contract Agreements
              </h1>
              <p className="text-[13px] text-ink-secondary mt-1 max-w-xl leading-relaxed">
                Bind sanctioned Work Orders to legal templates, record SHCIL e-stamp references, and generate Word or A4 print deeds.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" icon={Plus} onClick={handleCreateNew}>
              New Agreement
            </Button>
            <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={handleExportExcel}>
              Export .xlsx
            </Button>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => setIsReportModalOpen(true)}>
              Print Register
            </Button>
          </div>

          {/* Unboxed Inline Typographic Summary (separated by vertical hairlines) */}
          <div className="pt-2 border-t border-hairline flex flex-wrap items-baseline gap-x-8 gap-y-3">
            <div>
              <span className="text-[11px] text-ink-muted block">Executed / Active</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-ink">
                {activeCount}{' '}
                <span className="text-xs font-normal text-ink-muted">/ {agreements.length}</span>
              </span>
            </div>
            <div className="sm:border-l sm:border-hairline sm:pl-8">
              <span className="text-[11px] text-ink-muted block">Aggregate E-Stamp Duty</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-ink">
                {formatCurrency(totalStampDuty)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Interactive Standard Forms Index */}
        <div className="lg:col-span-5 bg-surface-subtle/70 rounded-lg border border-hairline overflow-hidden">
          <div className="px-4 py-2.5 border-b border-hairline flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
              Filter by Contract Form
            </span>
            <span className="text-[11px] text-ink-muted">Click to filter</span>
          </div>
          <div className="divide-y divide-hairline bg-surface">
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = templateFilter === tpl.id;
              const count =
                tpl.id === 'ALL'
                  ? agreements.length
                  : agreements.filter((a) => a.templateType === tpl.id).length;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateFilter(tpl.id)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between text-left transition-colors ${
                    active ? 'bg-cobalt-50/70' : 'hover:bg-surface-hover'
                  }`}
                >
                  <div className="min-w-0 pr-3">
                    <span
                      className={`text-xs font-medium block truncate ${
                        active ? 'text-cobalt-800 font-semibold' : 'text-ink'
                      }`}
                    >
                      {tpl.label}
                    </span>
                    <span className="text-[11px] text-ink-muted block truncate">{tpl.sub}</span>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      active ? 'text-cobalt-700 font-semibold' : 'text-ink-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Agreements Ledger */}
      <DataTable
        toolbar={tableToolbar}
        columns={columns}
        data={filteredAgreements}
        emptyTitle="No Agreements Found"
        emptyDescription="No contract agreements have been executed yet or none match your filter."
        emptyActionLabel="New Agreement"
        onEmptyAction={handleCreateNew}
      />

      <AgreementModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPrefillWoId('');
        }}
        onSave={handleSave}
        editingAgreement={editingAgreement}
        initialWorkOrderId={prefillWoId}
      />

      <AgreementPrintPreviewModal
        isOpen={Boolean(previewAgreement)}
        onClose={() => setPreviewAgreement(null)}
        agreement={previewAgreement}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="Official Contract Agreements Register Report"
        subtitle="Commercial Infrastructure Project & Contract Operations"
        reportType="agreements"
        data={filteredAgreements}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete Agreement Entry?"
        message="Are you sure you want to delete this agreement? The associated Work Order will remain unaffected."
        confirmText="Delete Agreement"
      />
    </div>
  );
}
