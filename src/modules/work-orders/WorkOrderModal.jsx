import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';

export default function WorkOrderModal({ isOpen, onClose, onSave, editingWorkOrder }) {
  const { financialYears, subdivisions, workOrders, activeFY } = useApp();

  const [formData, setFormData] = useState({
    tenderNumber: '',
    workOrderNumber: '',
    workOrderDate: new Date().toISOString().split('T')[0],
    td: '',
    emdNumber: '',
    estimateNumber: '',
    workOrderAmount: '',
    status: 'Issued',
    emdAmount: '',
    sdAmount: '',
    financialYear: activeFY || '',
    subdivisionId: '',
    subdivisionName: '',
    title: '',
    contractorName: '',
    stipulatedDateOfCompletion: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const activeSubs = subdivisions.filter((s) => s.status === 'Active');
    if (editingWorkOrder) {
      setFormData({
        tenderNumber: editingWorkOrder.tenderNumber || '',
        workOrderNumber: editingWorkOrder.workOrderNumber || '',
        workOrderDate: editingWorkOrder.workOrderDate || '',
        td: editingWorkOrder.td || '',
        emdNumber: editingWorkOrder.emdNumber || '',
        estimateNumber: editingWorkOrder.estimateNumber || '',
        workOrderAmount: editingWorkOrder.workOrderAmount ?? '',
        status: editingWorkOrder.status || 'Issued',
        emdAmount: editingWorkOrder.emdAmount ?? '',
        sdAmount: editingWorkOrder.sdAmount ?? '',
        financialYear: editingWorkOrder.financialYear || activeFY || '',
        subdivisionId: editingWorkOrder.subdivisionId || '',
        subdivisionName: editingWorkOrder.subdivisionName || '',
        title: editingWorkOrder.title || '',
        contractorName: editingWorkOrder.contractorName || '',
        stipulatedDateOfCompletion: editingWorkOrder.stipulatedDateOfCompletion || '',
      });
    } else {
      const defaultSub = activeSubs[0] || subdivisions[0] || null;
      setFormData({
        tenderNumber: '',
        workOrderNumber: '',
        workOrderDate: new Date().toISOString().split('T')[0],
        td: '',
        emdNumber: '',
        estimateNumber: '',
        workOrderAmount: '',
        status: 'Issued',
        emdAmount: '',
        sdAmount: '',
        financialYear: activeFY || financialYears[0]?.label || '',
        subdivisionId: defaultSub?.id || defaultSub?._id || '',
        subdivisionName: defaultSub?.name || '',
        title: '',
        contractorName: '',
        stipulatedDateOfCompletion: '',
      });
    }
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingWorkOrder, isOpen]);

  const selectableSubdivisions = subdivisions.filter(
    (s) =>
      s.status === 'Active' ||
      (editingWorkOrder && (s.id === formData.subdivisionId || s._id === formData.subdivisionId))
  );

  const handleSubdivisionChange = (e) => {
    const subId = e.target.value;
    const found = subdivisions.find((s) => s.id === subId || s._id === subId);
    setFormData((prev) => ({
      ...prev,
      subdivisionId: subId,
      subdivisionName: found ? found.name : '',
    }));
  };

  const validate = () => {
    const errs = {};
    // Required core fields
    if (!formData.tenderNumber.trim()) {
      errs.tenderNumber = 'Tender Number is required';
    }
    if (!formData.workOrderNumber.trim()) {
      errs.workOrderNumber = 'Work Order Number is required';
    } else {
      const normalizedWo = formData.workOrderNumber.trim().toLowerCase();
      const editingId = editingWorkOrder?.id || editingWorkOrder?._id;
      const duplicate = (workOrders || []).find(
        (w) =>
          (w.workOrderNumber || '').trim().toLowerCase() === normalizedWo &&
          (w.id || w._id) !== editingId
      );
      if (duplicate) {
        errs.workOrderNumber = `Work Order Number "${formData.workOrderNumber.trim()}" already exists`;
      }
    }

    if (!formData.workOrderDate) {
      errs.workOrderDate = 'Work Order Date is required';
    }

    if (
      formData.workOrderDate &&
      formData.stipulatedDateOfCompletion &&
      new Date(formData.stipulatedDateOfCompletion) < new Date(formData.workOrderDate)
    ) {
      errs.stipulatedDateOfCompletion = 'Completion date cannot be earlier than Work Order Date';
    }

    if (formData.workOrderAmount === '' || isNaN(Number(formData.workOrderAmount)) || Number(formData.workOrderAmount) < 0) {
      errs.workOrderAmount = 'Please enter a valid Work Order Amount';
    }

    if (formData.emdAmount !== '' && (isNaN(Number(formData.emdAmount)) || Number(formData.emdAmount) < 0)) {
      errs.emdAmount = 'EMD Amount cannot be negative';
    }

    if (formData.sdAmount !== '' && (isNaN(Number(formData.sdAmount)) || Number(formData.sdAmount) < 0)) {
      errs.sdAmount = 'SD Amount cannot be negative';
    }

    if (!formData.financialYear) {
      errs.financialYear = 'Please select or create a Financial Year first';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const sanitizedData = {
      ...formData,
      workOrderAmount: Number(formData.workOrderAmount) || 0,
      emdAmount: formData.emdAmount !== '' ? Number(formData.emdAmount) : 0,
      sdAmount: formData.sdAmount !== '' ? Number(formData.sdAmount) : 0,
    };

    onSave(sanitizedData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingWorkOrder ? 'Edit Work Order' : 'Create Work Order'}
      subtitle="Manage contract details, project scope, budget amounts, and execution schedule"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="w-full sm:w-auto shadow-sm">
            {editingWorkOrder ? 'Save Work Order' : 'Issue Work Order'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {/* Core Identifiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <Input
            label="Tender Number"
            name="tenderNumber"
            placeholder="Enter tender number"
            value={formData.tenderNumber}
            onChange={(e) => setFormData({ ...formData, tenderNumber: e.target.value })}
            required
            error={errors.tenderNumber}
          />

          <Input
            label="Work Order Number"
            name="workOrderNumber"
            placeholder="Enter work order number"
            value={formData.workOrderNumber}
            onChange={(e) => setFormData({ ...formData, workOrderNumber: e.target.value })}
            required
            error={errors.workOrderNumber}
          />
        </div>

        {/* Work Description & Contractor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <Input
            label="Name of Work / Project Description"
            name="title"
            placeholder="Enter project or scope description"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            helperText="Sanctioned work nomenclature"
          />

          <Input
            label="Contractor / Agency Name"
            name="contractorName"
            placeholder="Enter contractor or vendor name"
            value={formData.contractorName}
            onChange={(e) => setFormData({ ...formData, contractorName: e.target.value })}
            helperText="Awarded firm or registered vendor"
          />
        </div>

        {/* Dates and Preserved TD */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <Input
            label="Work Order Date"
            name="workOrderDate"
            type="date"
            value={formData.workOrderDate}
            onChange={(e) => setFormData({ ...formData, workOrderDate: e.target.value })}
            required
            error={errors.workOrderDate}
          />

          <Input
            label="TD"
            name="td"
            placeholder="Enter TD code / technical grade"
            value={formData.td}
            onChange={(e) => setFormData({ ...formData, td: e.target.value })}
            helperText="Technical / tender classification"
          />

          <Input
            label="Estimate Number"
            name="estimateNumber"
            placeholder="Enter sanctioned estimate number"
            value={formData.estimateNumber}
            onChange={(e) => setFormData({ ...formData, estimateNumber: e.target.value })}
            helperText="Sanctioned estimate reference"
          />
        </div>

        {/* EMD & Financials */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <Input
            label="Work Order Amount"
            name="workOrderAmount"
            type="number"
            step="0.01"
            prefix="₹"
            placeholder="0.00"
            value={formData.workOrderAmount}
            onChange={(e) => setFormData({ ...formData, workOrderAmount: e.target.value })}
            required
            error={errors.workOrderAmount}
          />

          <Input
            label="EMD Number"
            name="emdNumber"
            placeholder="Enter EMD receipt / reference number"
            value={formData.emdNumber}
            onChange={(e) => setFormData({ ...formData, emdNumber: e.target.value })}
            helperText="Earnest Money Deposit reference"
          />

          <Input
            label="EMD Amount"
            name="emdAmount"
            type="number"
            step="0.01"
            prefix="₹"
            placeholder="0.00"
            value={formData.emdAmount}
            onChange={(e) => setFormData({ ...formData, emdAmount: e.target.value })}
            error={errors.emdAmount}
          />
        </div>

        {/* SD Amount & Associations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Input
            label="SD Amount"
            name="sdAmount"
            type="number"
            step="0.01"
            prefix="₹"
            placeholder="0.00"
            value={formData.sdAmount}
            onChange={(e) => setFormData({ ...formData, sdAmount: e.target.value })}
            error={errors.sdAmount}
            helperText="Security Deposit amount"
          />

          <Select
            label="Status / Options"
            name="status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'Draft', label: 'Draft' },
              { value: 'Issued', label: 'Issued' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Terminated', label: 'Terminated' },
            ]}
          />

          <Select
            label="Financial Year Association"
            name="financialYear"
            value={formData.financialYear}
            onChange={(e) => setFormData({ ...formData, financialYear: e.target.value })}
            options={financialYears.map((fy) => ({
              value: fy.label,
              label: `FY ${fy.label}`,
            }))}
            placeholder="Select Financial Year"
            error={errors.financialYear}
            helperText={financialYears.length === 0 ? 'Create a Financial Year first' : undefined}
            required
          />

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

        <Input
          label="Stipulated Date of Completion"
          name="stipulatedDateOfCompletion"
          type="date"
          value={formData.stipulatedDateOfCompletion}
          onChange={(e) => setFormData({ ...formData, stipulatedDateOfCompletion: e.target.value })}
          error={errors.stipulatedDateOfCompletion}
          helperText="Target handover date as per contract terms"
        />
      </form>
    </Modal>
  );
}
