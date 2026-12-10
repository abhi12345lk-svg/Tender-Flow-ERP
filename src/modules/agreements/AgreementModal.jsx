import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';

export default function AgreementModal({ isOpen, onClose, onSave, editingAgreement, initialWorkOrderId = '' }) {
  const { workOrders, agreements = [] } = useApp();

  const [formData, setFormData] = useState({
    agreementNumber: '',
    workOrderId: '',
    workOrderNumber: '',
    tenderNumber: '',
    contractorName: '',
    templateType: 'Form F-2 (Lump Sum Contract)',
    agreementDate: new Date().toISOString().split('T')[0],
    stampDutyNumber: '',
    stampDutyAmount: '',
    status: 'Active',
    clausesCount: 36,
    documentTitle: '',
    content: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingAgreement) {
      setFormData({
        agreementNumber: editingAgreement.agreementNumber || '',
        workOrderId: editingAgreement.workOrderId || '',
        workOrderNumber: editingAgreement.workOrderNumber || '',
        tenderNumber: editingAgreement.tenderNumber || '',
        contractorName: editingAgreement.contractorName || '',
        templateType: editingAgreement.templateType || 'Form F-2 (Lump Sum Contract)',
        agreementDate: editingAgreement.agreementDate || '',
        stampDutyNumber: editingAgreement.stampDutyNumber || '',
        stampDutyAmount: editingAgreement.stampDutyAmount ?? '',
        status: editingAgreement.status || 'Active',
        clausesCount: editingAgreement.clausesCount ?? 36,
        documentTitle: editingAgreement.documentTitle || '',
        content: editingAgreement.content || '',
      });
    } else {
      const defaultWo = initialWorkOrderId
        ? workOrders.find((w) => w.id === initialWorkOrderId || w._id === initialWorkOrderId)
        : null;
      setFormData({
        agreementNumber: '',
        workOrderId: defaultWo?._id || defaultWo?.id || '',
        workOrderNumber: defaultWo?.workOrderNumber || '',
        tenderNumber: defaultWo?.tenderNumber || '',
        contractorName: defaultWo?.contractorName || '',
        templateType: 'Form F-2 (Lump Sum Contract)',
        agreementDate: new Date().toISOString().split('T')[0],
        stampDutyNumber: '',
        stampDutyAmount: '',
        status: 'Active',
        clausesCount: 36,
        documentTitle: defaultWo ? `Agreement for ${defaultWo.title || defaultWo.workOrderNumber}` : '',
        content: '',
      });
    }
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingAgreement, isOpen, initialWorkOrderId]);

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
        documentTitle: `Agreement for ${wo.title || wo.workOrderNumber}`,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        workOrderId: '',
        workOrderNumber: '',
        tenderNumber: '',
        contractorName: '',
        documentTitle: '',
      }));
    }
  };

  const validate = () => {
    const errs = {};
    const agreementNo = formData.agreementNumber.trim();
    const editingId = editingAgreement?.id || editingAgreement?._id;

    if (!agreementNo) {
      errs.agreementNumber = 'Agreement Number is required';
    } else {
      const duplicate = agreements.find(
        (a) =>
          String(a.agreementNumber || '').trim().toLowerCase() === agreementNo.toLowerCase() &&
          (a.id || a._id) !== editingId
      );
      if (duplicate) {
        errs.agreementNumber = `Agreement Number "${agreementNo}" already exists`;
      }
    }

    if (!formData.workOrderId) {
      errs.workOrderId = 'Please select a related Work Order';
    }
    if (!formData.agreementDate) {
      errs.agreementDate = 'Agreement Date is required';
    }
    if (formData.stampDutyAmount !== '' && (isNaN(Number(formData.stampDutyAmount)) || Number(formData.stampDutyAmount) < 0)) {
      errs.stampDutyAmount = 'Stamp Duty Amount cannot be negative';
    }
    if (formData.clausesCount !== '' && (isNaN(Number(formData.clausesCount)) || Number(formData.clausesCount) < 1)) {
      errs.clausesCount = 'Clauses count must be at least 1';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...formData,
      agreementNumber: formData.agreementNumber.trim(),
      stampDutyNumber: formData.stampDutyNumber.trim(),
      stampDutyAmount: Number(formData.stampDutyAmount) || 0,
      clausesCount: Number(formData.clausesCount) || 1,
    });
    onClose();
  };

  const templateOptions = [
    { value: 'Form F-2 (Lump Sum Contract)', label: 'Form F-2 (Lump Sum Contract)' },
    { value: 'Form B-1 (Item Rate Contract)', label: 'Form B-1 (Item Rate Contract)' },
    { value: 'EPC Turnkey Infrastructure Contract', label: 'EPC Turnkey Infrastructure Contract' },
    { value: 'Minor Repair & Maintenance Agreement', label: 'Minor Maintenance Agreement' },
  ];
  if (formData.templateType && !templateOptions.some((o) => o.value === formData.templateType)) {
    templateOptions.push({ value: formData.templateType, label: formData.templateType });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingAgreement ? 'Edit Agreement' : 'New Contract Agreement'}
      subtitle="Link related work order, assign legal template, and configure contract clauses"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="w-full sm:w-auto shadow-sm">
            {editingAgreement ? 'Save Changes' : 'Execute Agreement'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Related Work Order Selector */}
        <div className="p-3.5 bg-surface-subtle/60 rounded-lg border border-hairline">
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
            <option value="">-- Choose Work Order to Bind Agreement --</option>
            {workOrders.map((wo) => (
              <option key={wo.id || wo._id} value={wo.id || wo._id}>
                {wo.workOrderNumber} | Tender: {wo.tenderNumber} - {wo.title || 'Work'}
              </option>
            ))}
          </select>
          {errors.workOrderId && <p className="mt-1 text-xs text-[#A61B1B]">{errors.workOrderId}</p>}

          {formData.workOrderId && (
            <div className="mt-2.5 pt-2 border-t border-hairline text-xs flex flex-wrap gap-4 text-ink-secondary">
              <div>
                <span className="text-ink-muted">Contractor: </span>
                <span className="font-medium text-ink">{formData.contractorName}</span>
              </div>
              <div>
                <span className="text-ink-muted">Tender: </span>
                <span className="font-mono text-ink">{formData.tenderNumber}</span>
              </div>
            </div>
          )}
        </div>

        {/* Agreement No, Template and Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <Input
            label="Agreement Number"
            name="agreementNumber"
            value={formData.agreementNumber}
            onChange={(e) => setFormData({ ...formData, agreementNumber: e.target.value })}
            placeholder="Enter agreement reference number"
            required
            error={errors.agreementNumber}
            helperText="Legal agreement identifier"
          />

          <Select
            label="Contract Template Form"
            name="templateType"
            value={formData.templateType}
            onChange={(e) => setFormData({ ...formData, templateType: e.target.value })}
            options={templateOptions}
          />

          <Input
            label="Agreement Execution Date"
            name="agreementDate"
            type="date"
            value={formData.agreementDate}
            onChange={(e) => setFormData({ ...formData, agreementDate: e.target.value })}
            required
            error={errors.agreementDate}
          />
        </div>

        {/* Stamp Duty, Status & Clauses Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Input
            label="E-Stamp Duty Certificate No."
            name="stampDutyNumber"
            value={formData.stampDutyNumber}
            onChange={(e) => setFormData({ ...formData, stampDutyNumber: e.target.value })}
            placeholder="Enter e-stamp certificate number"
          />

          <Input
            label="Stamp Duty Amount"
            name="stampDutyAmount"
            type="number"
            step="0.01"
            prefix="₹"
            value={formData.stampDutyAmount}
            onChange={(e) => setFormData({ ...formData, stampDutyAmount: e.target.value })}
            error={errors.stampDutyAmount}
          />

          <Input
            label="Clauses Count"
            name="clausesCount"
            type="number"
            min="1"
            value={formData.clausesCount}
            onChange={(e) => setFormData({ ...formData, clausesCount: e.target.value })}
            error={errors.clausesCount}
          />

          <Select
            label="Agreement Status"
            name="status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'Active', label: 'Active (Legally Enforceable)' },
              { value: 'Draft', label: 'Draft (Under Vetting)' },
              { value: 'Executed', label: 'Executed (Fully Signed)' },
              { value: 'Closed', label: 'Closed / Discharged' },
            ]}
          />
        </div>

        {/* Document Editing / Formatting Entry Point */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-ink-secondary">
              Contract Clauses &amp; Terms
            </label>
            <span className="text-[11px] text-ink-muted">Editable Clause Body</span>
          </div>
          <textarea
            rows={5}
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Enter standard clauses, terms of execution, penalty covenants..."
            className="block w-full rounded-md border border-hairline-strong text-xs p-3 font-mono leading-relaxed focus:border-cobalt-700 focus:outline-none focus:ring-1 focus:ring-cobalt-700 bg-surface text-ink"
          />
        </div>
      </form>
    </Modal>
  );
}
