import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { printElement } from '../../utils/printHelper';
import { api } from '../../services/apiClient';
import { dataService } from '../../services/dataService';
import { useApp } from '../../context/AppContext';
import {
  getWorkOrderBaseline,
  createProposedAmendment,
  validateAmendmentInput,
} from '../../services/workOrders/amendmentService';
import {
  FileText,
  Calendar,
  ShieldCheck,
  Receipt,
  FileSignature,
  Layers,
  TrendingUp,
  Printer,
  Plus,
  History,
  AlertTriangle,
} from 'lucide-react';

export default function WorkOrderDetailModal({ isOpen, onClose, workOrder, onEdit }) {
  const navigate = useNavigate();
  const { updateWorkOrder } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [related, setRelated] = useState(null);
  const [loadingRelated, setLoadingRelated] = useState(false);

  const [isAddingAmendment, setIsAddingAmendment] = useState(false);
  const [amendmentForm, setAmendmentForm] = useState({
    referenceNumber: '',
    amendmentDate: new Date().toISOString().split('T')[0],
    reason: '',
    proposedAmount: '',
    proposedCompletionDate: '',
    timeExtensionDays: '',
    submittedBy: 'Project Manager / Operations Lead',
    remarks: '',
  });
  const [amendmentErrors, setAmendmentErrors] = useState({});

  useEffect(() => {
    if (!isOpen || !workOrder) {
      setRelated(null);
      return;
    }

    const fetchRelated = async () => {
      const woId = workOrder._id || workOrder.id;
      if (!woId) return;

      try {
        setLoadingRelated(true);
        let relatedData = null;

        try {
          const res = await api.workOrders.getById(woId);
          if (res?.data?.related) {
            relatedData = res.data.related;
          }
        } catch {
          // Offline fallback
        }

        if (!relatedData) {
          relatedData = await dataService.getRelatedRecordsForWorkOrder(workOrder);
        }

        setRelated(relatedData);
      } catch (err) {
        console.warn('Could not load related records:', err.message);
      } finally {
        setLoadingRelated(false);
      }
    };

    fetchRelated();
  }, [isOpen, workOrder]);

  if (!workOrder) return null;

  const baseline = getWorkOrderBaseline(workOrder);
  const amendments = Array.isArray(workOrder.amendments) ? workOrder.amendments : [];

  const linkedAgreements = related?.agreements || [];
  const linkedBills = related?.billingRecords || related?.bills || [];
  const linkedFmd = related?.fmdRecords || related?.fmdDeposits || [];

  const handleCreateAmendment = async (e) => {
    e.preventDefault();
    const validation = validateAmendmentInput(amendmentForm);
    if (!validation.isValid) {
      setAmendmentErrors(validation.errors);
      return;
    }

    const updatedWo = createProposedAmendment(workOrder, amendmentForm);
    const targetId = workOrder._id || workOrder.id;
    await updateWorkOrder(targetId, updatedWo);

    setIsAddingAmendment(false);
    setAmendmentForm({
      referenceNumber: '',
      amendmentDate: new Date().toISOString().split('T')[0],
      reason: '',
      proposedAmount: '',
      proposedCompletionDate: '',
      timeExtensionDays: '',
      submittedBy: 'Project Manager / Operations Lead',
      remarks: '',
    });
    setAmendmentErrors({});
  };

  const totalBilled = related?.summary?.totalBilled || 0;
  const woAmount = workOrder.workOrderAmount || 0;
  const billingProgress =
    related?.summary?.billingProgressPercent ||
    (woAmount > 0 ? Math.min(100, Math.round((totalBilled / woAmount) * 100)) : 0);
  const remainingAmount = related?.summary?.remainingAmount ?? Math.max(0, woAmount - totalBilled);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Work Order ${workOrder.workOrderNumber}`}
      subtitle={`Tender ${workOrder.tenderNumber} · FY ${workOrder.financialYear}`}
      size="xl"
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <div className="text-[11px] text-ink-muted hidden sm:block font-mono">
            Ref: {workOrder.workOrderNumber}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
              Close
            </Button>
            <Button
              variant="navy"
              icon={Printer}
              onClick={() =>
                printElement('printable-document', {
                  title: `WorkOrder_${workOrder.workOrderNumber?.replace(/[\/\\]/g, '_') || 'Sanction'}`,
                })
              }
              className="w-full sm:w-auto"
            >
              Print / Save PDF
            </Button>
            {onEdit && (
              <Button
                variant="primary"
                onClick={() => {
                  onClose();
                  onEdit(workOrder);
                }}
                className="w-full sm:w-auto"
              >
                Edit Work Order
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 no-print">
        {/* Work Summary Header */}
        <div className="pb-4 border-b border-hairline flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-ink leading-snug">
              {workOrder.title || 'Project Infrastructure Work Order'}
            </h3>
            <p className="mt-1 text-xs text-ink-secondary">
              Contractor: <span className="font-medium text-ink">{workOrder.contractorName || 'Registered Vendor'}</span>
            </p>
          </div>
          <Badge variant={workOrder.status}>{workOrder.status}</Badge>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-hairline text-xs gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 font-medium border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'overview'
                ? 'border-cobalt-700 text-ink font-semibold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Specifications
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('related')}
            className={`px-3.5 py-2 font-medium border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'related'
                ? 'border-cobalt-700 text-ink font-semibold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Linked Records
            {related && (
              <span className="ml-1 font-mono text-[10.5px] text-cobalt-700">
                ({linkedAgreements.length + linkedBills.length + linkedFmd.length})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('amendments')}
            className={`px-3.5 py-2 font-medium border-b-2 transition-colors flex items-center gap-1.5 shrink-0 ${
              activeTab === 'amendments'
                ? 'border-cobalt-700 text-ink font-semibold'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Amendments &amp; Baseline
            {amendments.length > 0 && (
              <span className="ml-1 font-mono text-[10.5px] text-[#804E0D]">({amendments.length})</span>
            )}
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Clean Specification Table */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 border border-hairline rounded-lg divide-y sm:divide-y-0 divide-hairline text-xs bg-surface">
              <div className="p-3.5 sm:border-b sm:border-r border-hairline flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Tender Number</dt>
                <dd className="font-mono font-semibold text-ink">{workOrder.tenderNumber}</dd>
              </div>
              <div className="p-3.5 sm:border-b border-hairline flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Work Order Number</dt>
                <dd className="font-mono font-semibold text-ink">{workOrder.workOrderNumber}</dd>
              </div>
              <div className="p-3.5 sm:border-b sm:border-r border-hairline flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Work Order Date</dt>
                <dd className="font-mono tabular-nums text-ink">{formatDate(workOrder.workOrderDate)}</dd>
              </div>
              <div className="p-3.5 sm:border-b border-hairline flex items-center justify-between gap-4">
                <dt className="text-ink-muted">TD (Preserved Field)</dt>
                <dd className="font-mono text-ink">{workOrder.td || '—'}</dd>
              </div>
              <div className="p-3.5 sm:border-r border-hairline flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Estimate Number</dt>
                <dd className="font-mono text-ink">{workOrder.estimateNumber || '—'}</dd>
              </div>
              <div className="p-3.5 flex items-center justify-between gap-4">
                <dt className="text-ink-muted">Subdivision</dt>
                <dd className="font-medium text-ink">{workOrder.subdivisionName || 'General Division'}</dd>
              </div>
            </dl>

            {/* Financial Provisions Strip */}
            <div className="border border-hairline rounded-lg bg-surface-subtle/40 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-hairline bg-surface flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                  Financial &amp; Deposit Provisions
                </span>
                <span className="text-[11px] text-ink-muted flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Completion: <strong className="font-mono text-ink">{formatDate(workOrder.stipulatedDateOfCompletion)}</strong>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface">
                <div className="p-4">
                  <span className="text-[11px] text-ink-muted block">Work Order Amount</span>
                  <span className="font-mono text-lg font-semibold tabular-nums text-cobalt-700 mt-0.5 block">
                    {formatCurrency(workOrder.workOrderAmount)}
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-[11px] text-ink-muted block">
                    EMD ({workOrder.emdNumber || 'No Ref'})
                  </span>
                  <span className="font-mono text-base font-semibold tabular-nums text-ink mt-0.5 block">
                    {formatCurrency(workOrder.emdAmount)}
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-[11px] text-ink-muted block">Security Deposit (SD)</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-ink mt-0.5 block">
                    {formatCurrency(workOrder.sdAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'related' && (
          <div className="space-y-5">
            <div className="p-4 rounded-lg border border-hairline bg-surface space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-cobalt-700" />
                  Financial Realization
                </span>
                <span className="font-mono font-semibold text-cobalt-700 tabular-nums">
                  {billingProgress}% Disbursed
                </span>
              </div>

              <div className="w-full bg-surface-subtle rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-cobalt-700 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, billingProgress))}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 pt-1 text-xs">
                <div>
                  <span className="text-[11px] text-ink-muted block">Sanctioned</span>
                  <span className="font-mono font-semibold tabular-nums text-ink">{formatCurrency(woAmount)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-ink-muted block">Total Billed</span>
                  <span className="font-mono font-semibold tabular-nums text-[#15573B]">{formatCurrency(totalBilled)}</span>
                </div>
                <div>
                  <span className="text-[11px] text-ink-muted block">Remaining</span>
                  <span className="font-mono font-semibold tabular-nums text-ink-secondary">{formatCurrency(remainingAmount)}</span>
                </div>
              </div>
            </div>

            {loadingRelated ? (
              <div className="text-center py-6 text-xs text-ink-muted">
                Resolving linked agreements, bills, and security deposits...
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-ink flex items-center gap-1.5">
                      <FileSignature className="h-3.5 w-3.5 text-cobalt-700" />
                      Agreements &amp; Contracts ({linkedAgreements.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/agreements', {
                          state: { createForWorkOrderId: workOrder._id || workOrder.id },
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-cobalt-600 hover:text-cobalt-800"
                    >
                      <Plus className="h-3 w-3" />
                      Draft Agreement
                    </button>
                  </div>
                  {linkedAgreements.length > 0 ? (
                    <div className="border border-hairline rounded-lg divide-y divide-hairline bg-surface">
                      {linkedAgreements.map((agr) => (
                        <button
                          key={agr._id || agr.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate('/agreements');
                          }}
                          className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-surface-hover transition-colors"
                        >
                          <div>
                            <span className="font-semibold font-mono text-cobalt-700 block">{agr.agreementNumber}</span>
                            <span className="text-[11px] text-ink-muted">
                              {agr.templateType || 'Standard Contract'} &middot; {formatDate(agr.agreementDate)}
                            </span>
                          </div>
                          <Badge variant={agr.status}>{agr.status}</Badge>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">No agreement linked to this work order yet.</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-ink flex items-center gap-1.5">
                      <Receipt className="h-3.5 w-3.5 text-[#15573B]" />
                      Billing Vouchers ({linkedBills.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/billing', {
                          state: { createForWorkOrderId: workOrder._id || workOrder.id },
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-cobalt-600 hover:text-cobalt-800"
                    >
                      <Plus className="h-3 w-3" />
                      Record Bill
                    </button>
                  </div>
                  {linkedBills.length > 0 ? (
                    <div className="border border-hairline rounded-lg divide-y divide-hairline bg-surface">
                      {linkedBills.map((bill) => (
                        <button
                          key={bill._id || bill.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate('/billing');
                          }}
                          className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-surface-hover transition-colors"
                        >
                          <div>
                            <span className="font-semibold font-mono text-cobalt-700 block">{bill.invoiceNumber}</span>
                            <span className="text-[11px] text-ink-muted font-mono tabular-nums">
                              Gross {formatCurrency(bill.totalAmount || bill.amount)} &middot; Net{' '}
                              {formatCurrency(bill.netPayable ?? bill.amount)} &middot; {formatDate(bill.invoiceDate)}
                            </span>
                          </div>
                          <Badge variant={bill.status}>{bill.status}</Badge>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">No billing vouchers submitted yet.</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-ink flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-ink-secondary" />
                      FMD / Security Deposits ({linkedFmd.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/fmd-sd', {
                          state: { createForWorkOrderId: workOrder._id || workOrder.id },
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-cobalt-600 hover:text-cobalt-800"
                    >
                      <Plus className="h-3 w-3" />
                      Register FMD / SD
                    </button>
                  </div>
                  {linkedFmd.length > 0 ? (
                    <div className="border border-hairline rounded-lg divide-y divide-hairline bg-surface">
                      {linkedFmd.map((fmd) => (
                        <button
                          key={fmd._id || fmd.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate('/fmd-sd');
                          }}
                          className="w-full text-left px-3.5 py-2.5 flex items-center justify-between hover:bg-surface-hover transition-colors"
                        >
                          <div>
                            <span className="font-semibold font-mono text-cobalt-700 block">
                              Tender {fmd.tenderNumber}
                            </span>
                            <span className="text-[11px] text-ink-muted font-mono tabular-nums">
                              SD {formatCurrency(fmd.sdAmount)} &middot; {fmd.instrumentType || 'Bank Guarantee'}
                            </span>
                          </div>
                          <Badge variant={fmd.fmdStatus}>{fmd.fmdStatus}</Badge>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-ink-muted italic">No FMD / SD security record linked.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'amendments' && (
          <div className="space-y-4">
            <div className="border border-hairline rounded-lg overflow-hidden bg-surface">
              <div className="px-4 py-2.5 border-b border-hairline bg-surface-subtle/60 flex items-center justify-between">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-cobalt-700" />
                  Preserved Contractual Baseline
                </h4>
                <span className="text-[11px] font-mono text-ink-muted">Sanction Protected</span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-hairline text-xs">
                <div className="p-3.5">
                  <span className="text-[11px] text-ink-muted block">Original Sanctioned</span>
                  <span className="font-mono font-semibold tabular-nums text-ink mt-0.5 block">
                    {formatCurrency(baseline.originalSanctionedAmount)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11px] text-ink-muted block">Original Completion</span>
                  <span className="font-mono text-ink mt-0.5 block">
                    {formatDate(baseline.originalStipulatedCompletionDate)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11px] text-ink-muted block">Active Value</span>
                  <span className="font-mono font-semibold tabular-nums text-cobalt-700 mt-0.5 block">
                    {formatCurrency(workOrder.workOrderAmount)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11px] text-ink-muted block">Proposals</span>
                  <span className="font-mono font-semibold tabular-nums text-ink mt-0.5 block">
                    {amendments.length} recorded
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-md border border-hairline border-l-[3px] border-l-[#B45309] bg-[#FCF6E8]/50 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="h-4 w-4 text-[#804E0D] shrink-0 mt-0.5" />
              <div className="text-ink-secondary">
                <strong className="text-ink">Approval Required:</strong> Scope variations and time extensions stay in <em>Pending Approval</em> while original baseline figures remain preserved.
              </div>
            </div>

            {isAddingAmendment ? (
              <form onSubmit={handleCreateAmendment} className="p-4 rounded-lg border border-hairline bg-surface-subtle/40 space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-hairline">
                  <h4 className="font-semibold text-ink">Draft Proposed Amendment</h4>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setIsAddingAmendment(false);
                      setAmendmentErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Input
                    label="Proposal Reference No."
                    name="referenceNumber"
                    value={amendmentForm.referenceNumber}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, referenceNumber: e.target.value })}
                    required
                    error={amendmentErrors.referenceNumber}
                    placeholder="e.g. REV-2026-088"
                  />
                  <Input
                    label="Submission Date"
                    name="amendmentDate"
                    type="date"
                    value={amendmentForm.amendmentDate}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, amendmentDate: e.target.value })}
                    required
                    error={amendmentErrors.amendmentDate}
                  />
                  <Input
                    label="Proposed Revised Amount"
                    name="proposedAmount"
                    type="number"
                    prefix="₹"
                    placeholder={String(workOrder.workOrderAmount || '')}
                    value={amendmentForm.proposedAmount}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, proposedAmount: e.target.value })}
                    helperText="Baseline amount preserved"
                  />
                  <Input
                    label="Proposed Completion Date"
                    name="proposedCompletionDate"
                    type="date"
                    value={amendmentForm.proposedCompletionDate}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, proposedCompletionDate: e.target.value })}
                  />
                  <Input
                    label="Time Extension (Days)"
                    name="timeExtensionDays"
                    type="number"
                    placeholder="e.g. 60"
                    value={amendmentForm.timeExtensionDays}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, timeExtensionDays: e.target.value })}
                  />
                  <Input
                    label="Submitting Authority"
                    name="submittedBy"
                    value={amendmentForm.submittedBy}
                    onChange={(e) => setAmendmentForm({ ...amendmentForm, submittedBy: e.target.value })}
                  />
                </div>

                <Input
                  label="Technical Justification"
                  name="reason"
                  value={amendmentForm.reason}
                  onChange={(e) => setAmendmentForm({ ...amendmentForm, reason: e.target.value })}
                  required
                  error={amendmentErrors.reason}
                  placeholder="Describe variation or extension justification"
                />

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setIsAddingAmendment(false);
                      setAmendmentErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" variant="primary" type="submit">
                    Record Amendment
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end">
                <Button size="sm" variant="outline" icon={Plus} onClick={() => setIsAddingAmendment(true)}>
                  Propose Amendment
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                Amendment Log ({amendments.length})
              </h4>

              {amendments.map((amd, idx) => (
                <div key={amd.id || idx} className="p-3.5 rounded-lg border border-hairline bg-surface space-y-2 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-hairline">
                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-semibold text-ink">{amd.amendmentNumber}</span>
                      <span className="text-ink-muted text-[11px]">Ref {amd.referenceNumber}</span>
                      <span className="text-ink-muted text-[11px]">&middot; {formatDate(amd.amendmentDate)}</span>
                    </div>
                    <Badge variant="warning">{amd.status?.replace('Departmental ', '') || 'Pending Approval'}</Badge>
                  </div>

                  <p className="text-ink-secondary">
                    <strong className="text-ink">Reason:</strong> {amd.reason}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-ink-muted block">Proposed Amount</span>
                      <strong className="font-mono text-ink">{formatCurrency(amd.proposedAmount)}</strong>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Proposed Completion</span>
                      <strong className="font-mono text-ink">{formatDate(amd.proposedCompletionDate)}</strong>
                    </div>
                    <div>
                      <span className="text-ink-muted block">Submitted By</span>
                      <strong className="text-ink">{amd.submittedBy || 'Project Lead'}</strong>
                    </div>
                  </div>
                </div>
              ))}

              {amendments.length === 0 && (
                <div className="p-6 rounded-lg border border-dashed border-hairline-strong text-center text-xs text-ink-muted">
                  No amendments recorded. Original sanctioned baseline remains in force.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Printable Work Order Summary Sheet */}
      <div id="printable-document" className="hidden print:block bg-white p-6 font-sans text-slate-900 space-y-4 max-w-3xl mx-auto">
        <div className="text-center border-b-2 border-slate-900 pb-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-600">
            TENDERFLOW ERP &middot; WORKS &amp; CONTRACT MANAGEMENT
          </h2>
          <h3 className="text-sm font-extrabold uppercase mt-1 text-slate-900">
            WORK ORDER SPECIFICATION &amp; FINANCIAL SUMMARY
          </h3>
          <div className="flex justify-center gap-4 text-[10px] text-slate-500 mt-1 font-mono">
            <span>WO Ref: {workOrder.workOrderNumber}</span>
            <span>&middot;</span>
            <span>Tender Ref: {workOrder.tenderNumber}</span>
            <span>&middot;</span>
            <span>FY: {workOrder.financialYear}</span>
          </div>
        </div>

        <div className="border p-3 rounded bg-slate-50 text-xs grid grid-cols-2 gap-2">
          <div><span className="font-semibold text-slate-600 block">Project / Work Title:</span><span className="font-bold text-slate-900">{workOrder.title}</span></div>
          <div><span className="font-semibold text-slate-600 block">Awarded Contractor:</span><span className="font-bold text-slate-900">{workOrder.contractorName}</span></div>
          <div><span className="font-semibold text-slate-600 block">Work Order Date:</span><span className="font-bold text-slate-900">{formatDate(workOrder.workOrderDate)}</span></div>
          <div><span className="font-semibold text-slate-600 block">Stipulated Completion:</span><span className="font-bold text-slate-900">{formatDate(workOrder.stipulatedDateOfCompletion)}</span></div>
          <div><span className="font-semibold text-slate-600 block">TD (Preserved Field):</span><span className="font-mono text-slate-900">{workOrder.td || '-'}</span></div>
          <div><span className="font-semibold text-slate-600 block">Estimate Number:</span><span className="font-mono text-slate-900">{workOrder.estimateNumber || '-'}</span></div>
          <div><span className="font-semibold text-slate-600 block">Subdivision Association:</span><span className="text-slate-900">{workOrder.subdivisionName || 'Division General'}</span></div>
          <div><span className="font-semibold text-slate-600 block">Execution Status:</span><span className="font-bold text-slate-900">{workOrder.status}</span></div>
        </div>

        <div className="border p-3 rounded bg-white text-xs">
          <h4 className="font-bold uppercase text-slate-800 mb-2">Financial Valuation &amp; Statutory Provisions</h4>
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 bg-slate-50 rounded"><span className="text-slate-500 text-[10px] block">Sanctioned WO Value</span><span className="font-bold text-slate-900">{formatCurrency(workOrder.workOrderAmount)}</span></div>
            <div className="p-2 bg-slate-50 rounded"><span className="text-slate-500 text-[10px] block">Earnest Money (EMD)</span><span className="font-bold text-slate-900">{formatCurrency(workOrder.emdAmount)}</span></div>
            <div className="p-2 bg-slate-50 rounded"><span className="text-slate-500 text-[10px] block">Security Deposit (SD)</span><span className="font-bold text-slate-900">{formatCurrency(workOrder.sdAmount)}</span></div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs">
          <div>
            <p className="text-slate-500 font-medium">Reconciled by:</p>
            <div className="mt-8 border-t border-slate-400 w-44 mb-1" />
            <p className="font-bold text-slate-900">Finance &amp; Accounts Manager</p>
            <p className="text-slate-500 text-[11px]">Finance &amp; Project Accounts</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <p className="text-slate-500 font-medium">Approved &amp; Authorized by:</p>
            <div className="mt-8 border-t border-slate-400 w-44 mb-1 sm:ml-auto" />
            <p className="font-bold text-slate-900">Operations Director / Project Head</p>
            <p className="text-slate-500 text-[11px]">Contract &amp; Execution Division</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
