import React from 'react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { printElement } from '../../utils/printHelper';
import { calculateBillingBreakdown, DEFAULT_BILLING_RATES } from '../../services/billing/billingCalculationConfig';
import { Printer } from 'lucide-react';

export default function BillingDetailModal({ isOpen, onClose, billing, onEdit }) {
  if (!billing) return null;

  const breakdown = calculateBillingBreakdown(
    billing.amount,
    billing.gstRate ?? DEFAULT_BILLING_RATES.gst.defaultRate,
    billing.deductions || {}
  );
  const { deductionBreakdown } = breakdown;
  const totalDeductions = billing.totalDeductions ?? breakdown.totalDeductions;
  const netPayable = billing.netPayable ?? breakdown.netPayable;
  const gstAmount = billing.gstAmount ?? breakdown.gstAmount;
  const effectiveGstRate = billing.gstRate ?? DEFAULT_BILLING_RATES.gst.defaultRate;
  const cgstAmount = billing.cgst ?? breakdown.cgst;
  const sgstAmount = billing.sgst ?? breakdown.sgst;
  const billTypeLabel = billing.billType || 'RA Bill';

  const handlePrint = () => {
    printElement('printable-document', {
      title: `Bill_Voucher_${billing.invoiceNumber?.replace(/[\/\\]/g, '_') || 'Voucher'}`,
    });
  };

  const deductionRows = [
    {
      head: 'Security Deposit (SD)',
      basis: deductionBreakdown.sd.isExempt
        ? 'Exempted'
        : deductionBreakdown.sd.isOverridden
          ? 'Manual Override'
          : `${deductionBreakdown.sd.rate}% on Base`,
      base: formatCurrency(deductionBreakdown.sd.baseValue),
      amount: deductionBreakdown.sd.amount,
    },
    {
      head: 'Income Tax TDS (Sec 194C)',
      basis: deductionBreakdown.itTds.isExempt
        ? 'Exempted'
        : deductionBreakdown.itTds.isOverridden
          ? 'Manual Override'
          : `${deductionBreakdown.itTds.rate}% on Base`,
      base: formatCurrency(deductionBreakdown.itTds.baseValue),
      amount: deductionBreakdown.itTds.amount,
    },
    {
      head: 'Labour Welfare Cess (BOCW)',
      basis: deductionBreakdown.labourCess.isExempt
        ? 'Exempted'
        : deductionBreakdown.labourCess.isOverridden
          ? 'Manual Override'
          : `${deductionBreakdown.labourCess.rate}% on Base`,
      base: formatCurrency(deductionBreakdown.labourCess.baseValue),
      amount: deductionBreakdown.labourCess.amount,
    },
    {
      head: 'GST TDS (Sec 51 CGST)',
      basis: deductionBreakdown.gstTds.isExempt
        ? 'Exempted'
        : deductionBreakdown.gstTds.isOverridden
          ? 'Manual Override'
          : deductionBreakdown.gstTds.amount > 0
            ? `${deductionBreakdown.gstTds.rate}% on Base`
            : 'Not Applied',
      base: formatCurrency(deductionBreakdown.gstTds.baseValue),
      amount: deductionBreakdown.gstTds.amount,
    },
    {
      head: 'Mineral Royalty',
      basis: 'Seigniorage Schedule',
      base: '—',
      amount: deductionBreakdown.royalty.amount,
    },
    {
      head: 'Penalty / Withheld',
      basis: 'Liquidated Damages',
      base: '—',
      amount: deductionBreakdown.penalty.amount,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Bill Voucher ${billing.invoiceNumber}`}
      subtitle={`Work Order ${billing.workOrderNumber} · ${billing.subdivisionName || 'General'}`}
      size="lg"
      footer={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <div className="text-[11px] text-ink-muted hidden sm:block font-mono">
            Ref: {billing.invoiceNumber}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
              Close
            </Button>
            <Button variant="navy" icon={Printer} onClick={handlePrint} className="w-full sm:w-auto">
              Print / Save PDF
            </Button>
            {onEdit && (
              <Button
                variant="primary"
                onClick={() => {
                  onClose();
                  onEdit(billing);
                }}
                className="w-full sm:w-auto"
              >
                Edit Bill
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-xs no-print">
        {/* Contractor & Dates Summary */}
        <div className="pb-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] text-ink-muted block">Contractor / Vendor</span>
            <span className="text-[15px] font-semibold text-ink">{billing.contractorName}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-hairline bg-surface-subtle text-ink-secondary">
              {billTypeLabel}
            </span>
            <Badge variant={billing.status}>{billing.status}</Badge>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 border border-hairline rounded-lg divide-x divide-y sm:divide-y-0 divide-hairline bg-surface">
          <div className="p-3">
            <dt className="text-[11px] text-ink-muted">Invoice Date</dt>
            <dd className="font-mono font-medium text-ink mt-0.5">{formatDate(billing.invoiceDate)}</dd>
          </div>
          <div className="p-3">
            <dt className="text-[11px] text-ink-muted">Completion</dt>
            <dd className="font-mono font-medium text-ink mt-0.5">{formatDate(billing.dateOfCompletion)}</dd>
          </div>
          <div className="p-3">
            <dt className="text-[11px] text-ink-muted">Handover</dt>
            <dd className="font-mono font-medium text-ink mt-0.5">{formatDate(billing.dateOfHandover)}</dd>
          </div>
          <div className="p-3">
            <dt className="text-[11px] text-ink-muted">Tender Ref</dt>
            <dd className="font-mono font-medium text-ink mt-0.5">{billing.tenderNumber}</dd>
          </div>
        </dl>

        {/* Valuation & GST Strip */}
        <div className="border border-hairline rounded-lg overflow-hidden bg-surface">
          <div className="px-4 py-2 border-b border-hairline bg-surface-subtle/60 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
            Valuation &amp; GST Computation
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
            <div className="p-3.5">
              <span className="text-[11px] text-ink-muted block">Basic Amount</span>
              <span className="font-mono text-base font-semibold tabular-nums text-ink mt-0.5 block">
                {formatCurrency(billing.amount)}
              </span>
            </div>
            <div className="p-3.5">
              <span className="text-[11px] text-ink-muted block">GST ({effectiveGstRate}%)</span>
              <span className="font-mono text-base font-semibold tabular-nums text-cobalt-700 mt-0.5 block">
                {formatCurrency(gstAmount)}
              </span>
              <span className="text-[10.5px] font-mono text-ink-muted block mt-0.5">
                CGST {formatCurrency(cgstAmount)} &middot; SGST {formatCurrency(sgstAmount)}
              </span>
            </div>
            <div className="p-3.5">
              <span className="text-[11px] text-ink-muted block">Gross Total</span>
              <span className="font-mono text-base font-semibold tabular-nums text-ink mt-0.5 block">
                {formatCurrency(billing.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Statutory Deductions Scrutiny Table */}
        <div className="border border-hairline rounded-lg overflow-hidden bg-surface">
          <div className="px-4 py-2.5 border-b border-hairline bg-surface-subtle/60 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
              Statutory Deductions Breakdown
            </span>
            <span className="font-mono font-semibold text-[#A61B1B] tabular-nums">
              &minus;{formatCurrency(totalDeductions)}
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle/30 text-ink-muted border-b border-hairline text-[11px]">
              <tr>
                <th className="px-4 py-2 font-medium">Statutory Head</th>
                <th className="px-3 py-2 font-medium">Basis</th>
                <th className="px-3 py-2 font-medium text-right">Base Value</th>
                <th className="px-4 py-2 font-medium text-right">Withheld</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {deductionRows.map((r) => (
                <tr key={r.head}>
                  <td className="px-4 py-2 font-medium text-ink">{r.head}</td>
                  <td className="px-3 py-2 text-ink-muted">{r.basis}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-ink-secondary">{r.base}</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums font-semibold text-ink">
                    {formatCurrency(r.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#ECF6F0]/70 border-t border-hairline">
              <tr>
                <td colSpan={3} className="px-4 py-3 font-semibold text-[#15573B]">
                  Net Passed Disbursable Amount
                </td>
                <td className="px-4 py-3 text-right font-mono text-base font-semibold tabular-nums text-[#15573B]">
                  {formatCurrency(netPayable)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {billing.remarks && (
          <div className="p-3 rounded-md border border-hairline bg-surface-subtle/40 text-ink-secondary">
            <span className="font-semibold text-ink block mb-0.5">Scrutiny Remarks</span>
            {billing.remarks}
          </div>
        )}
      </div>

      {/* Printable Contractor Running Account Bill Voucher */}
      <div id="printable-document" className="hidden print:block bg-white p-6 font-sans text-slate-900 space-y-4 max-w-3xl mx-auto">
        <div className="text-center border-b-2 border-slate-900 pb-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-600">
            TENDERFLOW ERP &middot; WORKS &amp; CONTRACT MANAGEMENT
          </h2>
          <h3 className="text-sm font-extrabold uppercase mt-1 text-slate-900">
            CONTRACTOR PAYMENT VOUCHER &amp; TAX SCRUTINY SUMMARY
          </h3>
          <div className="flex justify-center gap-4 text-[10px] text-slate-500 mt-1 font-mono">
            <span>Invoice Ref: {billing.invoiceNumber}</span>
            <span>&middot;</span>
            <span>Type: {billTypeLabel}</span>
            <span>&middot;</span>
            <span>Work Order: {billing.workOrderNumber}</span>
            <span>&middot;</span>
            <span>Tender: {billing.tenderNumber}</span>
          </div>
        </div>

        <div className="border p-3 rounded bg-slate-50 text-xs grid grid-cols-2 gap-2">
          <div><span className="font-semibold text-slate-600 block">Awarded Contractor:</span><span className="font-bold text-slate-900">{billing.contractorName}</span></div>
          <div><span className="font-semibold text-slate-600 block">Subdivision Association:</span><span className="font-bold text-slate-900">{billing.subdivisionName || 'General'}</span></div>
          <div><span className="font-semibold text-slate-600 block">Invoice Date:</span><span className="text-slate-900">{formatDate(billing.invoiceDate)}</span></div>
          <div><span className="font-semibold text-slate-600 block">Date of Completion:</span><span className="text-slate-900">{formatDate(billing.dateOfCompletion)}</span></div>
          <div><span className="font-semibold text-slate-600 block">Date of Handover:</span><span className="text-slate-900">{formatDate(billing.dateOfHandover)}</span></div>
          <div><span className="font-semibold text-slate-600 block">Bill Status:</span><span className="font-bold text-slate-900">{billing.status}</span></div>
        </div>

        <div className="border rounded overflow-hidden text-xs">
          <div className="bg-slate-100 p-2 font-bold uppercase text-slate-800 border-b">
            A. Work Valuation &amp; GST Computation
          </div>
          <table className="w-full text-left">
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="p-2 text-slate-600">Basic Value of Works Executed:</td>
                <td className="p-2 font-mono font-bold text-right text-slate-900">{formatCurrency(billing.amount)}</td>
              </tr>
              <tr>
                <td className="p-2 text-slate-600">Goods and Services Tax GST ({effectiveGstRate}%):</td>
                <td className="p-2 font-mono font-bold text-right text-blue-700">
                  {formatCurrency(gstAmount)} (CGST {formatCurrency(cgstAmount)} + SGST {formatCurrency(sgstAmount)})
                </td>
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td className="p-2 text-slate-800 uppercase">Gross Bill Amount (Basic + GST):</td>
                <td className="p-2 font-mono text-right text-blue-900">{formatCurrency(billing.totalAmount)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="border rounded overflow-hidden text-xs">
          <div className="bg-slate-100 p-2 font-bold uppercase text-slate-800 border-b">
            B. Statutory &amp; Contractual Deductions
          </div>
          <table className="w-full text-left">
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="p-2 text-slate-600">Security Deposit SD Retention:</td>
                <td className="p-2 font-mono text-right text-rose-700">{formatCurrency(deductionBreakdown.sd.amount)}</td>
              </tr>
              <tr>
                <td className="p-2 text-slate-600">Income Tax TDS (Section 194C):</td>
                <td className="p-2 font-mono text-right text-rose-700">{formatCurrency(deductionBreakdown.itTds.amount)}</td>
              </tr>
              <tr>
                <td className="p-2 text-slate-600">Building &amp; Other Construction Workers Labour Cess:</td>
                <td className="p-2 font-mono text-right text-rose-700">{formatCurrency(deductionBreakdown.labourCess.amount)}</td>
              </tr>
              <tr>
                <td className="p-2 text-slate-600">GST TDS (Section 51 CGST):</td>
                <td className="p-2 font-mono text-right text-rose-700">{formatCurrency(deductionBreakdown.gstTds.amount)}</td>
              </tr>
              <tr>
                <td className="p-2 text-slate-600">Royalty / Material Clearance / Penalty:</td>
                <td className="p-2 font-mono text-right text-rose-700">
                  {formatCurrency((deductionBreakdown.royalty.amount || 0) + (deductionBreakdown.penalty.amount || 0))}
                </td>
              </tr>
              <tr className="bg-rose-50 font-bold">
                <td className="p-2 text-rose-900 uppercase">Total Deductions &amp; Retentions:</td>
                <td className="p-2 font-mono text-right text-rose-900">{formatCurrency(totalDeductions)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-3 rounded bg-emerald-50 border-2 border-emerald-300 flex items-center justify-between text-xs">
          <div>
            <span className="font-extrabold uppercase text-emerald-900 block text-xs">Net Disbursable Amount:</span>
            <span className="text-[10px] text-emerald-700">Approved Payable After Statutory Withholding</span>
          </div>
          <div className="text-lg font-black text-emerald-900 font-mono">{formatCurrency(netPayable)}</div>
        </div>

        <div className="pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs">
          <div>
            <p className="text-slate-500 font-medium">Audited &amp; Scrutinized by:</p>
            <div className="mt-8 border-t border-slate-400 w-44 mb-1" />
            <p className="font-bold text-slate-900">Finance &amp; Accounts Manager</p>
            <p className="text-slate-500 text-[11px]">Finance &amp; Project Accounts</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <p className="text-slate-500 font-medium">Passed for Payment by:</p>
            <div className="mt-8 border-t border-slate-400 w-44 mb-1 sm:ml-auto" />
            <p className="font-bold text-slate-900">Operations Director / Project Head</p>
            <p className="text-slate-500 text-[11px]">Contract &amp; Execution Management</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
