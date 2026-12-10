import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';
import { calculateBillingBreakdown, DEFAULT_BILLING_RATES } from '../../services/billing/billingCalculationConfig';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Calculator, AlertCircle, Percent, Info, ShieldAlert } from 'lucide-react';

export default function BillingModal({ isOpen, onClose, onSave, editingBilling, initialWorkOrderId = '' }) {
  const { workOrders, subdivisions, billingList = [] } = useApp();

  const [formData, setFormData] = useState({
    invoiceNumber: '',
    billType: 'RA Bill',
    invoiceDate: new Date().toISOString().split('T')[0],
    workOrderId: '',
    workOrderNumber: '',
    tenderNumber: '',
    contractorName: '',
    subdivisionId: '',
    subdivisionName: '',
    financialYear: '',
    dateOfCompletion: '',
    dateOfHandover: '',
    amount: '', // Basic amount
    gstRate: DEFAULT_BILLING_RATES.gst.defaultRate, // Configurable tax assumption
    status: 'Submitted',
    deductions: {
      sdAmount: '',
      tdsAmount: '',
      labourCess: '',
      royalty: '',
      penalty: '',
      gstTdsAmount: '',
      sdAmountExempt: false,
      tdsAmountExempt: false,
      labourCessExempt: false,
      gstTdsAmountExempt: false,
      applyGstTds: false,
    },
    remarks: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const activeSubs = subdivisions.filter((s) => s.status === 'Active');
    if (editingBilling) {
      setFormData({
        invoiceNumber: editingBilling.invoiceNumber || '',
        billType: editingBilling.billType || 'RA Bill',
        invoiceDate: editingBilling.invoiceDate || '',
        workOrderId: editingBilling.workOrderId || '',
        workOrderNumber: editingBilling.workOrderNumber || '',
        tenderNumber: editingBilling.tenderNumber || '',
        contractorName: editingBilling.contractorName || '',
        subdivisionId: editingBilling.subdivisionId || '',
        subdivisionName: editingBilling.subdivisionName || '',
        financialYear: editingBilling.financialYear || '',
        dateOfCompletion: editingBilling.dateOfCompletion || '',
        dateOfHandover: editingBilling.dateOfHandover || '',
        amount: editingBilling.amount ?? '',
        gstRate: editingBilling.gstRate ?? DEFAULT_BILLING_RATES.gst.defaultRate,
        status: editingBilling.status || 'Submitted',
        deductions: {
          sdAmount: editingBilling.deductions?.sdAmount ?? '',
          tdsAmount: editingBilling.deductions?.tdsAmount ?? '',
          labourCess: editingBilling.deductions?.labourCess ?? '',
          royalty: editingBilling.deductions?.royalty ?? '',
          penalty: editingBilling.deductions?.penalty ?? '',
          gstTdsAmount: editingBilling.deductions?.gstTdsAmount ?? '',
          sdAmountExempt: Boolean(editingBilling.deductions?.sdAmountExempt),
          tdsAmountExempt: Boolean(editingBilling.deductions?.tdsAmountExempt),
          labourCessExempt: Boolean(editingBilling.deductions?.labourCessExempt),
          gstTdsAmountExempt: Boolean(editingBilling.deductions?.gstTdsAmountExempt),
          applyGstTds: Boolean(
            editingBilling.deductions?.applyGstTds ||
              (Number(editingBilling.deductions?.gstTdsAmount) > 0 &&
                !editingBilling.deductions?.gstTdsAmountExempt)
          ),
        },
        remarks: editingBilling.remarks || '',
      });
    } else {
      const defaultWo = initialWorkOrderId
        ? workOrders.find((w) => w.id === initialWorkOrderId || w._id === initialWorkOrderId)
        : null;
      const defaultSub =
        (defaultWo?.subdivisionId &&
          subdivisions.find((s) => s.id === defaultWo.subdivisionId || s._id === defaultWo.subdivisionId)) ||
        activeSubs[0] ||
        subdivisions[0] ||
        null;

      setFormData({
        invoiceNumber: '',
        billType: 'RA Bill',
        invoiceDate: new Date().toISOString().split('T')[0],
        workOrderId: defaultWo?._id || defaultWo?.id || '',
        workOrderNumber: defaultWo?.workOrderNumber || '',
        tenderNumber: defaultWo?.tenderNumber || '',
        contractorName: defaultWo?.contractorName || '',
        subdivisionId: defaultWo?.subdivisionId || defaultSub?.id || defaultSub?._id || '',
        subdivisionName: defaultWo?.subdivisionName || defaultSub?.name || '',
        financialYear: defaultWo?.financialYear || '',
        dateOfCompletion: '',
        dateOfHandover: '',
        amount: '',
        gstRate: DEFAULT_BILLING_RATES.gst.defaultRate,
        status: 'Submitted',
        deductions: {
          sdAmount: '',
          tdsAmount: '',
          labourCess: '',
          royalty: '',
          penalty: '',
          gstTdsAmount: '',
          sdAmountExempt: false,
          tdsAmountExempt: false,
          labourCessExempt: false,
          gstTdsAmountExempt: false,
          applyGstTds: false,
        },
        remarks: '',
      });
    }
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingBilling, isOpen, initialWorkOrderId]);

  const selectableSubdivisions = subdivisions.filter(
    (s) =>
      s.status === 'Active' ||
      (editingBilling && (s.id === formData.subdivisionId || s._id === formData.subdivisionId))
  );

  const handleWorkOrderSelect = (e) => {
    const selectedId = e.target.value;
    const wo = workOrders.find((w) => w.id === selectedId || w._id === selectedId);
    if (wo) {
      setFormData((prev) => ({
        ...prev,
        workOrderId: wo._id || wo.id,
        workOrderNumber: wo.workOrderNumber,
        tenderNumber: wo.tenderNumber,
        contractorName: wo.contractorName || '',
        subdivisionId: wo.subdivisionId || prev.subdivisionId,
        subdivisionName: wo.subdivisionName || prev.subdivisionName,
        financialYear: wo.financialYear || prev.financialYear || '',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        workOrderId: '',
        workOrderNumber: '',
        tenderNumber: '',
        contractorName: '',
        financialYear: '',
      }));
    }
  };

  const handleSubdivisionChange = (e) => {
    const subId = e.target.value;
    const found = subdivisions.find((s) => s.id === subId || s._id === subId);
    setFormData((prev) => ({
      ...prev,
      subdivisionId: subId,
      subdivisionName: found ? found.name : '',
    }));
  };

  const handleDeductionChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      deductions: {
        ...prev.deductions,
        [key]: value,
      },
    }));
  };

  // Centralized billing breakdown calculation
  const breakdown = calculateBillingBreakdown(formData.amount, formData.gstRate, formData.deductions);
  const { deductionBreakdown } = breakdown;

  const validate = () => {
    const errs = {};
    const invoiceNo = formData.invoiceNumber.trim();
    const editingId = editingBilling?.id || editingBilling?._id;

    if (!invoiceNo) {
      errs.invoiceNumber = 'Invoice Number is required';
    } else {
      const duplicate = billingList.find(
        (b) =>
          String(b.invoiceNumber || '').trim().toLowerCase() === invoiceNo.toLowerCase() &&
          (b.id || b._id) !== editingId
      );
      if (duplicate) {
        errs.invoiceNumber = `Invoice Number "${invoiceNo}" already exists`;
      }
    }

    if (!formData.invoiceDate) {
      errs.invoiceDate = 'Invoice Date is required';
    }
    if (
      formData.dateOfCompletion &&
      formData.dateOfHandover &&
      new Date(formData.dateOfHandover) < new Date(formData.dateOfCompletion)
    ) {
      errs.dateOfHandover = 'Handover date cannot be earlier than Completion date';
    }
    if (!formData.workOrderId) {
      errs.workOrderId = 'Please select a related Work Order';
    }
    if (formData.amount === '' || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      errs.amount = 'Please enter a valid positive Bill Amount';
    }
    if (
      formData.gstRate === '' ||
      isNaN(Number(formData.gstRate)) ||
      Number(formData.gstRate) < 0 ||
      Number(formData.gstRate) > 100
    ) {
      errs.gstRate = 'GST rate must be between 0% and 100%';
    }

    ['sdAmount', 'tdsAmount', 'labourCess', 'gstTdsAmount', 'royalty', 'penalty'].forEach((key) => {
      const val = formData.deductions[key];
      if (val !== '' && val !== null && val !== undefined && Number(val) < 0) {
        errs[key] = 'Amount cannot be negative';
      }
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const sanitizedData = {
      ...formData,
      invoiceNumber: formData.invoiceNumber.trim(),
      remarks: formData.remarks.trim(),
      amount: breakdown.baseAmount,
      gstRate: breakdown.gstRate,
      gstAmount: breakdown.gstAmount,
      cgst: breakdown.cgst,
      sgst: breakdown.sgst,
      totalAmount: breakdown.totalAmount,
      deductions: {
        ...breakdown.deductions,
      },
      totalDeductions: breakdown.totalDeductions,
      netPayable: breakdown.netPayable,
    };

    onSave(sanitizedData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBilling ? 'Edit Bill Record' : 'Create Running Account / Final Bill'}
      subtitle="Contractor invoice valuation, GST calculation, and statutory or contractual deductions"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="w-full sm:w-auto shadow-sm">
            {editingBilling ? 'Save Bill Record' : 'Record & Calculate Bill'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {/* Related Work Order & Subdivision Association */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 p-3.5 bg-surface-subtle/60 rounded-lg border border-hairline">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">
              Related Work Order <span className="text-[#A61B1B]">*</span>
            </label>
            <select
              value={formData.workOrderId}
              onChange={handleWorkOrderSelect}
              className={`block w-full rounded-md border text-[13px] py-2 px-3 bg-surface focus:outline-none focus:ring-1 focus:ring-cobalt-700 min-h-[38px] cursor-pointer ${
                errors.workOrderId ? 'border-[#D98282] bg-[#FDF7F7]' : 'border-hairline-strong'
              }`}
            >
              <option value="">-- Select Sanctioned Work Order --</option>
              {workOrders.map((wo) => (
                <option key={wo.id || wo._id} value={wo.id || wo._id}>
                  {wo.workOrderNumber} | {wo.tenderNumber} - {wo.title || 'Work'}
                </option>
              ))}
            </select>
            {errors.workOrderId && <p className="mt-1 text-xs text-[#A61B1B]">{errors.workOrderId}</p>}
          </div>

          <Select
            label="Business Unit / Subdivision"
            name="subdivisionId"
            value={formData.subdivisionId}
            onChange={handleSubdivisionChange}
            options={selectableSubdivisions.map((s) => ({
              value: s.id || s._id,
              label: s.status === 'Active' ? s.name : `${s.name} (Inactive)`,
            }))}
            placeholder="Select Business Unit"
          />
        </div>

        {/* Invoice Identifiers and Dates */}
        <div className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Input
              label="Invoice Number"
              name="invoiceNumber"
              value={formData.invoiceNumber}
              onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
              required
              error={errors.invoiceNumber}
              placeholder="Enter invoice / bill reference number"
            />

            <Select
              label="Bill Category"
              name="billType"
              value={formData.billType}
              onChange={(e) => setFormData({ ...formData, billType: e.target.value })}
              options={[
                { value: 'RA Bill', label: 'RA Bill (Running Account)' },
                { value: 'Final Bill', label: 'Final Bill' },
              ]}
            />

            <Input
              label="Invoice Date"
              name="invoiceDate"
              type="date"
              value={formData.invoiceDate}
              onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
              required
              error={errors.invoiceDate}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <Input
              label="Date of Completion"
              name="dateOfCompletion"
              type="date"
              value={formData.dateOfCompletion}
              onChange={(e) => setFormData({ ...formData, dateOfCompletion: e.target.value })}
              helperText="Site measurement date"
            />

            <Input
              label="Date of Handover"
              name="dateOfHandover"
              type="date"
              value={formData.dateOfHandover}
              onChange={(e) => setFormData({ ...formData, dateOfHandover: e.target.value })}
              error={errors.dateOfHandover}
              helperText="Site completion handover"
            />
          </div>
        </div>

        {/* Amount, GST, and Total Calculation */}
        <div className="p-4 rounded-lg border border-hairline bg-surface-subtle/50 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-hairline pb-2">
            <h4 className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5 text-cobalt-700" />
              Bill Valuation &amp; GST
            </h4>
            <span className="text-[11px] font-mono text-ink-muted">
              CGST (50%) + SGST (50%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Input
              label="Basic Bill Amount (Excl. GST)"
              name="amount"
              type="number"
              step="0.01"
              prefix="₹"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
              error={errors.amount}
            />

            <Input
              label="GST Rate (%)"
              name="gstRate"
              type="number"
              step="0.1"
              suffix="%"
              placeholder="18"
              value={formData.gstRate}
              onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
              required
              error={errors.gstRate}
              helperText={`GST Amount: ${formatCurrency(breakdown.gstAmount)}`}
            />

            <div className="w-full">
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">
                Total Amount (Incl. GST)
              </label>
              <div className="rounded-md border border-hairline bg-surface py-2 px-3 text-sm font-semibold text-ink font-mono tabular-nums min-h-[36px] flex items-center">
                {formatCurrency(breakdown.totalAmount)}
              </div>
              <span className="text-[11px] font-mono text-ink-muted mt-1 block">
                CGST {formatCurrency(breakdown.cgst)} &middot; SGST {formatCurrency(breakdown.sgst)}
              </span>
            </div>
          </div>
        </div>

        {/* Statutory Deduction Form */}
        <div className="p-4 rounded-lg border border-hairline bg-surface space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-hairline pb-2">
            <h4 className="text-xs font-semibold text-ink">
              Statutory Deductions (Withheld at Source)
            </h4>
            <span className="text-[11px] text-ink-muted">Leave blank for standard rate</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-medium text-ink-secondary">
                  SD Retention ({DEFAULT_BILLING_RATES.sd.defaultRate}% on Base)
                </span>
                <label className="inline-flex items-center gap-1 text-[10.5px] text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.deductions.sdAmountExempt)}
                    onChange={(e) => handleDeductionChange('sdAmountExempt', e.target.checked)}
                    className="rounded border-hairline-strong text-cobalt-700"
                  />
                  Exempt
                </label>
              </div>
              <Input
                name="sdAmount"
                type="number"
                step="0.01"
                prefix="₹"
                disabled={Boolean(formData.deductions.sdAmountExempt)}
                placeholder={
                  formData.deductions.sdAmountExempt
                    ? 'Exempt (₹0.00)'
                    : `Auto: ${formatCurrency(deductionBreakdown.sd.computedAmount)}`
                }
                value={formData.deductions.sdAmountExempt ? '' : formData.deductions.sdAmount}
                onChange={(e) => handleDeductionChange('sdAmount', e.target.value)}
                error={errors.sdAmount}
                helperText={`Applied: ${formatCurrency(deductionBreakdown.sd.appliedAmount)}${deductionBreakdown.sd.isOverridden ? ' (Manual)' : ''}`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-medium text-ink-secondary">
                  IT-TDS ({DEFAULT_BILLING_RATES.itTds.defaultRate}% on Base)
                </span>
                <label className="inline-flex items-center gap-1 text-[10.5px] text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.deductions.tdsAmountExempt)}
                    onChange={(e) => handleDeductionChange('tdsAmountExempt', e.target.checked)}
                    className="rounded border-hairline-strong text-cobalt-700"
                  />
                  Exempt
                </label>
              </div>
              <Input
                name="tdsAmount"
                type="number"
                step="0.01"
                prefix="₹"
                disabled={Boolean(formData.deductions.tdsAmountExempt)}
                placeholder={
                  formData.deductions.tdsAmountExempt
                    ? 'Exempt (₹0.00)'
                    : `Auto: ${formatCurrency(deductionBreakdown.itTds.computedAmount)}`
                }
                value={formData.deductions.tdsAmountExempt ? '' : formData.deductions.tdsAmount}
                onChange={(e) => handleDeductionChange('tdsAmount', e.target.value)}
                error={errors.tdsAmount}
                helperText={`Sec 194C: ${formatCurrency(deductionBreakdown.itTds.appliedAmount)}${deductionBreakdown.itTds.isOverridden ? ' (Manual)' : ''}`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-medium text-ink-secondary">
                  Labour Cess ({DEFAULT_BILLING_RATES.labourCess.defaultRate}% on Base)
                </span>
                <label className="inline-flex items-center gap-1 text-[10.5px] text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.deductions.labourCessExempt)}
                    onChange={(e) => handleDeductionChange('labourCessExempt', e.target.checked)}
                    className="rounded border-hairline-strong text-cobalt-700"
                  />
                  Exempt
                </label>
              </div>
              <Input
                name="labourCess"
                type="number"
                step="0.01"
                prefix="₹"
                disabled={Boolean(formData.deductions.labourCessExempt)}
                placeholder={
                  formData.deductions.labourCessExempt
                    ? 'Exempt (₹0.00)'
                    : `Auto: ${formatCurrency(deductionBreakdown.labourCess.computedAmount)}`
                }
                value={formData.deductions.labourCessExempt ? '' : formData.deductions.labourCess}
                onChange={(e) => handleDeductionChange('labourCess', e.target.value)}
                error={errors.labourCess}
                helperText={`BOCW: ${formatCurrency(deductionBreakdown.labourCess.appliedAmount)}${deductionBreakdown.labourCess.isOverridden ? ' (Manual)' : ''}`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-medium text-ink-secondary">
                  GST TDS (Sec 51)
                </span>
                <label className="inline-flex items-center gap-1 text-[10.5px] text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.deductions.applyGstTds) && !formData.deductions.gstTdsAmountExempt}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData((prev) => ({
                        ...prev,
                        deductions: {
                          ...prev.deductions,
                          applyGstTds: checked,
                          gstTdsAmountExempt: !checked ? false : prev.deductions.gstTdsAmountExempt,
                        },
                      }));
                    }}
                    className="rounded border-hairline-strong text-cobalt-700"
                  />
                  Apply 2%
                </label>
              </div>
              <Input
                name="gstTdsAmount"
                type="number"
                step="0.01"
                prefix="₹"
                placeholder={
                  formData.deductions.applyGstTds
                    ? `Auto: ${formatCurrency(deductionBreakdown.gstTds.computedAmount)}`
                    : 'Optional (> ₹2.5L)'
                }
                value={formData.deductions.gstTdsAmount}
                onChange={(e) => handleDeductionChange('gstTdsAmount', e.target.value)}
                error={errors.gstTdsAmount}
                helperText={`Applied: ${formatCurrency(deductionBreakdown.gstTds.appliedAmount)}`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-ink-secondary">Mineral Royalty</span>
                <span className="text-[10px] text-ink-muted">Seigniorage</span>
              </div>
              <Input
                name="royalty"
                type="number"
                step="0.01"
                prefix="₹"
                placeholder="0.00"
                value={formData.deductions.royalty}
                onChange={(e) => handleDeductionChange('royalty', e.target.value)}
                error={errors.royalty}
                helperText="Seigniorage per contract schedule"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-ink-secondary">Penalty / Withheld</span>
                <span className="text-[10px] text-ink-muted">Contractual</span>
              </div>
              <Input
                name="penalty"
                type="number"
                step="0.01"
                prefix="₹"
                placeholder="0.00"
                value={formData.deductions.penalty}
                onChange={(e) => handleDeductionChange('penalty', e.target.value)}
                error={errors.penalty}
                helperText="Liquidated damages or retention"
              />
            </div>
          </div>

          {/* Computed Net Summary */}
          <div className="mt-2 pt-3 border-t border-hairline flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <div className="text-ink-secondary font-mono tabular-nums">
              Total Deductions: <strong className="text-[#A61B1B]">{formatCurrency(breakdown.totalDeductions)}</strong>
            </div>
            <div className="text-[13px] font-semibold font-mono tabular-nums text-[#15573B] bg-[#ECF6F0] px-3 py-1.5 rounded border border-[#C5E2D1] w-full sm:w-auto text-center sm:text-right">
              Net Disbursable: {formatCurrency(breakdown.netPayable)}
            </div>
          </div>
        </div>

        {/* Status & Remarks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Bill Processing Status"
            name="status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'Draft', label: 'Draft' },
              { value: 'Submitted', label: 'Submitted (Project Team)' },
              { value: 'Under Review', label: 'Under Review (Accounts Verification)' },
              { value: 'Passed', label: 'Approved for Payment' },
            ]}
          />

          <Input
            label="Remarks / Verification Notes"
            name="remarks"
            placeholder="Enter measurement or billing verification notes"
            value={formData.remarks}
            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
          />
        </div>
      </form>
    </Modal>
  );
}
