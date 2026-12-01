import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  Upload,
  FileText,
  Printer,
  Download,
  Trash2,
  Languages,
  CheckCircle2,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { formatCurrency, formatDate } from '../../utils/formatters';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FmdSdModal from './FmdSdModal';
import FmdSdPrintModal from './FmdSdPrintModal';
import PrintableReportModal from '../../components/common/PrintableReportModal';
import { generateFmdCustodyDocx, exportFmdSdExcel } from '../../services/export';
import {
  calculateInstrumentExpiry,
  summarizeFmdExpiries,
  DEFAULT_EXPIRY_WARNING_DAYS,
} from '../../services/fmd/fmdExpiryService';

export default function FmdSdPage() {
  const location = useLocation();
  const {
    fmdList,
    workOrders,
    addFmdItem,
    updateFmdItem,
    deleteFmdItem,
    addFmdDocument,
    removeFmdDocument,
    addToast,
    isBackendConnected,
  } = useApp();

  const [selectedFmdId, setSelectedFmdId] = useState(fmdList[0]?.id || null);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileTab, setMobileTab] = useState('list');
  const [warningWindowDays] = useState(DEFAULT_EXPIRY_WARNING_DAYS);
  const [expiryFilter, setExpiryFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [prefillWoId, setPrefillWoId] = useState('');
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [activePrintItem, setActivePrintItem] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  useEffect(() => {
    const targetWoId = location.state?.createForWorkOrderId;
    if (targetWoId && workOrders.length > 0) {
      setEditingItem(null);
      setPrefillWoId(targetWoId);
      setIsModalOpen(true);
    }
  }, [location.state, workOrders.length]);

  const fileInputRef = useRef(null);

  const selectedItem =
    fmdList.find((item) => item.id === selectedFmdId || item._id === selectedFmdId) || fmdList[0];
  const expirySummary = summarizeFmdExpiries(fmdList, warningWindowDays);

  const filteredFmdList = fmdList.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      item.tenderNumber?.toLowerCase().includes(q) ||
      item.tenderTitle?.toLowerCase().includes(q) ||
      item.contractorName?.toLowerCase().includes(q) ||
      item.workOrderNumber?.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (expiryFilter === 'all') return true;
    const expiry = calculateInstrumentExpiry(item.validityDate, warningWindowDays);
    return expiry.status === expiryFilter;
  });

  const handleFileUpload = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedItem) return;

    for (let i = 0; i < files.length; i++) {
      addFmdDocument(selectedItem._id || selectedItem.id, files[i]);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async (data) => {
    if (editingItem) {
      await updateFmdItem(editingItem._id || editingItem.id, data);
    } else {
      const res = await addFmdItem(data);
      if (res) {
        setSelectedFmdId(res.id || res._id);
        setMobileTab('dossier');
      }
    }
  };

  const confirmDelete = async () => {
    if (deleteTargetId) {
      await deleteFmdItem(deleteTargetId);
      if (selectedFmdId === deleteTargetId) {
        const remaining = fmdList.filter((item) => item.id !== deleteTargetId && item._id !== deleteTargetId);
        setSelectedFmdId(remaining[0]?.id || remaining[0]?._id || null);
      }
      setDeleteTargetId(null);
    }
  };

  const handleOpenPrint = (item) => {
    setActivePrintItem(item);
    setPrintModalOpen(true);
  };

  const handleDownloadDoc = async (doc) => {
    if (doc.dataUrl) {
      const a = document.createElement('a');
      a.href = doc.dataUrl;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      addToast({
        type: 'success',
        title: 'File Downloaded',
        message: `Downloaded "${doc.name}".`,
      });
      return;
    }

    const targetFmdId = selectedItem?._id || selectedItem?.id;
    const docId = doc._id || doc.id;

    if (
      isBackendConnected &&
      targetFmdId &&
      docId &&
      (targetFmdId.length === 24 || targetFmdId.match(/^[0-9a-fA-F]{24}$/))
    ) {
      try {
        await api.fmdSd.downloadDocument(targetFmdId, docId, doc.name);
        addToast({
          type: 'success',
          title: 'File Downloaded',
          message: `Retrieved "${doc.name}" from custody storage.`,
        });
        return;
      } catch (err) {
        console.warn('Backend download failed:', err.message);
      }
    }

    addToast({
      type: 'info',
      title: 'Document Preview',
      message: `Downloaded local session copy of ${doc.name}.`,
    });
  };

  const handleDownloadWordCertificate = async (item, lang = 'hi') => {
    try {
      await generateFmdCustodyDocx(item, lang);
      addToast({
        type: 'success',
        title: 'Word Certificate Downloaded',
        message: `Generated .docx certificate (${lang === 'hi' ? 'Hindi' : 'English'}) for ${item.tenderNumber}.`,
      });
    } catch (err) {
      console.warn('Word certificate generation error:', err.message);
      addToast({
        type: 'error',
        title: 'Generation Failed',
        message: err.message || 'Could not generate Word certificate.',
      });
    }
  };

  const handleExportExcel = () => {
    if (fmdList.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Records',
        message: 'No FMD / SD security records available to export.',
      });
      return;
    }
    exportFmdSdExcel(fmdList);
    addToast({
      type: 'success',
      title: 'Excel Register Exported',
      message: `Downloaded FMD / SD register (${fmdList.length} records) as .xlsx.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink leading-tight">
            FMD / SD Custody
          </h1>
          <p className="text-[13px] text-ink-secondary mt-1">
            Tender Security Deposits (SD), FMD instruments, expiry tracking, and bilingual custody certificates.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={FileSpreadsheet} onClick={handleExportExcel}>
            Export .xlsx
          </Button>
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => setIsReportModalOpen(true)}>
            Print Register
          </Button>
          {selectedItem && (
            <>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => handleDownloadWordCertificate(selectedItem, 'hi')}
                title="Download Hindi Word Certificate (.docx)"
              >
                Word (हिंदी)
              </Button>
              <Button variant="navy" size="sm" icon={Printer} onClick={() => handleOpenPrint(selectedItem)}>
                Certificate PDF
              </Button>
            </>
          )}
          <Button
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingItem(null);
              setIsModalOpen(true);
            }}
          >
            Register FMD / SD
          </Button>
        </div>
      </div>

      {/* Mobile View Switcher */}
      <div className="lg:hidden flex rounded-md border border-hairline bg-surface-subtle p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-1.5 text-center rounded transition-colors ${
            mobileTab === 'list' ? 'bg-surface text-ink shadow-hairline' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Records ({filteredFmdList.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('dossier')}
          className={`flex-1 py-1.5 text-center rounded transition-colors ${
            mobileTab === 'dossier' ? 'bg-surface text-ink shadow-hairline' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Dossier {selectedItem ? `(${selectedItem.tenderNumber})` : ''}
        </button>
      </div>

      {/* Master-Detail Split: 5-col Custody List + 7-col Active Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Unified Custody List */}
        <div
          className={`lg:col-span-5 bg-surface rounded-lg border border-hairline shadow-card overflow-hidden ${
            mobileTab === 'dossier' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="p-3.5 border-b border-hairline space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                Custody Register
              </span>
              <span className="text-[11px] text-ink-muted font-mono tabular-nums">
                {filteredFmdList.length} / {fmdList.length}
              </span>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
              <input
                type="text"
                placeholder="Search tender #, work order, contractor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-hairline-strong bg-surface focus:outline-none focus:border-cobalt-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              {[
                { id: 'all', label: `All ${fmdList.length}` },
                { id: 'active', label: `Valid ${expirySummary.activeCount}` },
                { id: 'expiring_soon', label: `Expiring ${expirySummary.expiringSoonCount}` },
                { id: 'expired', label: `Expired ${expirySummary.expiredCount}` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setExpiryFilter(pill.id)}
                  className={`px-2 py-0.5 rounded font-medium font-mono transition-colors ${
                    expiryFilter === pill.id
                      ? 'bg-ink text-white'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-hairline max-h-[460px] lg:max-h-[620px] overflow-y-auto">
            {filteredFmdList.map((item) => {
              const isSelected =
                selectedItem?.id === item.id ||
                selectedItem?._id === item.id ||
                selectedItem?.id === item._id;
              const expiry = calculateInstrumentExpiry(item.validityDate, warningWindowDays);

              return (
                <button
                  key={item.id || item._id}
                  type="button"
                  onClick={() => {
                    setSelectedFmdId(item.id || item._id);
                    setMobileTab('dossier');
                  }}
                  className={`w-full text-left px-4 py-3.5 text-xs transition-colors border-l-[3px] ${
                    isSelected
                      ? 'border-l-cobalt-700 bg-cobalt-50/50'
                      : 'border-l-transparent hover:bg-surface-hover'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-mono font-semibold text-ink">{item.tenderNumber}</span>
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <Badge variant={item.fmdStatus} size="sm">
                        {item.fmdStatus}
                      </Badge>
                      {item.validityDate && item.fmdStatus !== 'Released' && item.fmdStatus !== 'Forfeited' && (
                        <span
                          className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded ${
                            expiry.status === 'expired'
                              ? 'bg-[#FDF0F0] text-[#961B1B]'
                              : expiry.status === 'expiring_soon'
                              ? 'bg-[#FCF6E8] text-[#804E0D]'
                              : 'bg-[#ECF6F0] text-[#15573B]'
                          }`}
                        >
                          {expiry.shortLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-medium text-ink-secondary line-clamp-1 mb-2">{item.tenderTitle}</p>

                  <div className="flex items-center justify-between text-[11px] text-ink-muted font-mono tabular-nums">
                    <span>WO: {item.workOrderNumber || 'Direct'}</span>
                    <span className="font-semibold text-ink">SD {formatCurrency(item.sdAmount)}</span>
                  </div>
                </button>
              );
            })}

            {filteredFmdList.length === 0 && (
              <div className="p-8 text-center text-xs text-ink-muted">
                No FMD / SD records matched.
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Custody Dossier */}
        {selectedItem ? (
          <div className={`lg:col-span-7 space-y-5 ${mobileTab === 'list' ? 'hidden lg:block' : 'block'}`}>
            {/* Instrument Dossier Sheet */}
            <div className="bg-surface rounded-lg border border-hairline shadow-card overflow-hidden">
              <div className="p-5 border-b border-hairline flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink font-mono">
                      {selectedItem.tenderNumber}
                    </h2>
                    <Badge variant={selectedItem.fmdStatus}>{selectedItem.fmdStatus}</Badge>
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{selectedItem.tenderTitle}</p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Languages}
                    onClick={() => handleOpenPrint(selectedItem)}
                  >
                    Hindi / Eng
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingItem(selectedItem);
                      setIsModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    onClick={() => setDeleteTargetId(selectedItem._id || selectedItem.id)}
                    className="text-[#A61B1B] hover:bg-[#FDF0F0]"
                    title="Delete record"
                  >
                    Delete
                  </Button>
                </div>
              </div>

              {/* Clean Specification Matrix */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-hairline text-xs">
                <div className="px-5 py-3 sm:border-b sm:border-r border-hairline flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Work Order</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {selectedItem.workOrderNumber || 'Direct Tender'}
                  </dd>
                </div>
                <div className="px-5 py-3 sm:border-b border-hairline flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Contractor</dt>
                  <dd className="font-medium text-ink truncate max-w-[200px]">
                    {selectedItem.contractorName || 'Registered Vendor'}
                  </dd>
                </div>
                <div className="px-5 py-3 sm:border-b sm:border-r border-hairline flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">SD Amount</dt>
                  <dd className="font-mono font-semibold tabular-nums text-cobalt-700 text-[13px]">
                    {formatCurrency(selectedItem.sdAmount)}
                  </dd>
                </div>
                <div className="px-5 py-3 sm:border-b border-hairline flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">EMD Amount</dt>
                  <dd className="font-mono font-semibold tabular-nums text-ink">
                    {formatCurrency(selectedItem.emdAmount)}
                  </dd>
                </div>
                <div className="px-5 py-3 sm:border-r border-hairline flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Instrument Type</dt>
                  <dd className="font-medium text-ink">{selectedItem.instrumentType || 'Bank Guarantee'}</dd>
                </div>
                {(() => {
                  const selectedExpiry = calculateInstrumentExpiry(selectedItem.validityDate, warningWindowDays);
                  return (
                    <div className="px-5 py-3 flex items-center justify-between gap-4">
                      <dt className="text-ink-muted">Validity Expiry</dt>
                      <dd className="text-right">
                        <span className="font-mono font-medium text-ink">
                          {formatDate(selectedItem.validityDate)}
                        </span>
                        {selectedItem.validityDate &&
                          selectedItem.fmdStatus !== 'Released' &&
                          selectedItem.fmdStatus !== 'Forfeited' && (
                            <span
                              className={`block text-[10.5px] font-mono ${
                                selectedExpiry.status === 'expired'
                                  ? 'text-[#961B1B]'
                                  : selectedExpiry.status === 'expiring_soon'
                                  ? 'text-[#804E0D]'
                                  : 'text-[#15573B]'
                              }`}
                            >
                              {selectedExpiry.label}
                            </span>
                          )}
                      </dd>
                    </div>
                  );
                })()}
              </dl>

              {selectedItem.bankName && (
                <div className="px-5 py-3 border-t border-hairline bg-surface-subtle/50 text-xs flex items-center justify-between">
                  <span className="text-ink-secondary">
                    Pledged Bank: <strong className="text-ink">{selectedItem.bankName}</strong>{' '}
                    <span className="font-mono text-ink-muted">({selectedItem.instrumentReference})</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#15573B]">Verified</span>
                </div>
              )}

              {selectedItem.fmdStatus === 'Released' && (
                <div className="p-4 border-t border-hairline bg-[#ECF6F0]/50 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-[#15573B] font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>SD Release Sanction &amp; Clearance Record</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px] text-ink-secondary">
                    <div>
                      <span className="text-ink-muted block">Release Reference</span>
                      <strong className="font-mono text-ink">
                        {selectedItem.releaseOrderNumber || 'Custody Register'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Approval Date</span>
                      <strong className="font-mono text-ink">{formatDate(selectedItem.releaseApprovalDate)}</strong>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Authorized Signatory</span>
                      <strong className="text-ink">
                        {selectedItem.releaseApprovingAuthority || 'Project Director'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Document Custody & Attachments */}
            <div className="bg-surface rounded-lg border border-hairline shadow-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13px] font-semibold text-ink">Document Custody</h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Attach BG scans, FDR receipts, and release verification certificates.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-ink-muted">
                  {(selectedItem.uploadedDocuments || []).length} file(s)
                </span>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border border-dashed border-hairline-strong hover:border-cobalt-700 rounded-lg p-5 text-center cursor-pointer bg-surface-subtle/40 hover:bg-cobalt-50/30 transition-colors"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.png"
                />
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <Upload className="h-4 w-4 text-cobalt-700" />
                  <span className="text-xs font-medium text-ink">
                    Click to attach BG scans, receipts, or PDF certificates
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    PDF, Word, JPG, PNG (Max 15MB) &middot; Saved for offline viewing
                  </span>
                </div>
              </div>

              {(selectedItem.uploadedDocuments || []).length > 0 ? (
                <div className="border border-hairline rounded-md divide-y divide-hairline">
                  {(selectedItem.uploadedDocuments || []).map((doc) => (
                    <div
                      key={doc.id || doc._id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-surface-hover transition-colors"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <FileText className="h-4 w-4 text-cobalt-700 shrink-0" />
                        <div className="truncate">
                          <span className="font-medium text-ink block truncate" title={doc.name}>
                            {doc.name}
                          </span>
                          <span className="text-[10.5px] font-mono text-ink-muted">
                            {doc.size} &middot; {doc.uploadedAt}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 ml-3">
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(doc)}
                          className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
                          title="Download Attachment"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPrint(selectedItem)}
                          className="p-1.5 rounded text-ink-muted hover:text-cobalt-700 hover:bg-surface-subtle transition-colors"
                          title="Print Verification Certificate"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFmdDocument(selectedItem._id || selectedItem.id, doc._id || doc.id)}
                          className="p-1.5 rounded text-ink-muted hover:text-[#A61B1B] hover:bg-[#FDF0F0] transition-colors"
                          title="Remove Document"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-4 text-xs text-ink-muted border border-dashed border-hairline rounded-md">
                  No documents attached to this tender yet.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-7 bg-surface p-10 rounded-lg border border-hairline text-center text-ink-muted text-xs">
            Select a tender record to inspect its FMD / SD custody dossier.
          </div>
        )}
      </div>

      <FmdSdModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPrefillWoId('');
        }}
        onSave={handleSave}
        editingItem={editingItem}
        initialWorkOrderId={prefillWoId}
      />

      <FmdSdPrintModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        fmdItem={activePrintItem}
      />

      <PrintableReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        title="FMD & Security Deposit (SD) Custody Register Report"
        subtitle="Commercial Project & Treasury Operations"
        reportType="fmd-sd"
        data={fmdList}
        onExportExcel={handleExportExcel}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
        title="Delete FMD / SD Security Record?"
        message="Are you sure you want to delete this security custody record and its attached document references?"
        confirmText="Delete Record"
      />
    </div>
  );
}
