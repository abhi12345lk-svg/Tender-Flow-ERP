import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';

export default function FinancialYearModal({ isOpen, onClose, onSave, editingFy }) {
  const { financialYears = [] } = useApp();

  const [formData, setFormData] = useState({
    label: '',
    startDate: '',
    endDate: '',
    status: 'Upcoming',
    description: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingFy) {
      setFormData({
        label: editingFy.label || '',
        startDate: editingFy.startDate || '',
        endDate: editingFy.endDate || '',
        status: editingFy.status || 'Upcoming',
        description: editingFy.description || '',
      });
    } else {
      const now = new Date();
      let startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      const existingLabels = new Set(financialYears.map((fy) => String(fy.label || '').trim()));
      let guard = 0;
      while (existingLabels.has(`${startYear}-${startYear + 1}`) && guard < 15) {
        startYear += 1;
        guard += 1;
      }
      setFormData({
        label: `${startYear}-${startYear + 1}`,
        startDate: `${startYear}-04-01`,
        endDate: `${startYear + 1}-03-31`,
        status: 'Upcoming',
        description: '',
      });
    }
    setErrors({});
  }, [editingFy, isOpen, financialYears]);

  const handleLabelChange = (nextLabel) => {
    const trimmed = nextLabel.trim();
    const match = /^(\d{4})-(\d{4})$/.exec(trimmed);
    if (!editingFy && match) {
      const startY = Number(match[1]);
      const endY = Number(match[2]);
      if (endY === startY + 1) {
        setFormData((prev) => ({
          ...prev,
          label: nextLabel,
          startDate: `${startY}-04-01`,
          endDate: `${endY}-03-31`,
        }));
        return;
      }
    }
    setFormData((prev) => ({ ...prev, label: nextLabel }));
  };

  const validate = () => {
    const errs = {};
    const label = formData.label.trim();
    const match = /^(\d{4})-(\d{4})$/.exec(label);
    let expectedStartYear = null;
    let expectedEndYear = null;

    if (!label) {
      errs.label = 'Financial Year label is required (e.g. 2024-2025)';
    } else if (!match) {
      errs.label = 'Format must be YYYY-YYYY (e.g. 2024-2025)';
    } else {
      expectedStartYear = Number(match[1]);
      expectedEndYear = Number(match[2]);
      if (expectedEndYear !== expectedStartYear + 1) {
        errs.label = `Financial year must cover consecutive years (e.g. ${expectedStartYear}-${expectedStartYear + 1})`;
      }
    }

    const editingId = editingFy?.id || editingFy?._id;
    const duplicateLabel = financialYears.find(
      (fy) =>
        String(fy.label || '').trim().toLowerCase() === label.toLowerCase() &&
        (fy.id || fy._id) !== editingId
    );
    if (duplicateLabel && !errs.label) {
      errs.label = `Financial Year "${label}" already exists`;
    }

    if (!formData.startDate) {
      errs.startDate = 'Start date is required';
    } else if (expectedStartYear !== null && !errs.label && formData.startDate !== `${expectedStartYear}-04-01`) {
      errs.startDate = `Start date must be 1st April (${expectedStartYear}-04-01)`;
    }

    if (!formData.endDate) {
      errs.endDate = 'End date is required';
    } else if (formData.startDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
      errs.endDate = 'End date must be strictly after Start date';
    } else if (expectedEndYear !== null && !errs.label && formData.endDate !== `${expectedEndYear}-03-31`) {
      errs.endDate = `End date must be 31st March (${expectedEndYear}-03-31)`;
    }

    if (formData.startDate && formData.endDate && !errs.startDate && !errs.endDate) {
      const startTs = new Date(formData.startDate).getTime();
      const endTs = new Date(formData.endDate).getTime();
      const overlap = financialYears.find((fy) => {
        if ((fy.id || fy._id) === editingId) return false;
        const fyStart = new Date(fy.startDate).getTime();
        const fyEnd = new Date(fy.endDate).getTime();
        return Number.isFinite(fyStart) && Number.isFinite(fyEnd) && startTs <= fyEnd && endTs >= fyStart;
      });
      if (overlap) {
        errs.startDate = `Date range overlaps with existing Financial Year ${overlap.label}`;
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...formData,
      label: formData.label.trim(),
      description: formData.description.trim(),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingFy ? 'Edit Financial Year' : 'Create Financial Year'}
      subtitle="Define fiscal cycle boundaries for works and billing ledgers"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="w-full sm:w-auto">
            {editingFy ? 'Save Changes' : 'Create Cycle'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Financial Year Label"
          name="label"
          placeholder="e.g. 2024-2025"
          value={formData.label}
          onChange={(e) => handleLabelChange(e.target.value)}
          required
          error={errors.label}
          helperText="Format: YYYY-YYYY (1 April to 31 March)"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            required
            error={errors.startDate}
            helperText="Standard FY begins 1st April"
          />

          <Input
            label="End Date"
            name="endDate"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            required
            error={errors.endDate}
            helperText="Standard FY concludes 31st March"
          />
        </div>

        <Select
          label="Status"
          name="status"
          value={formData.status}
          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
          options={[
            { value: 'Active', label: 'Active (Current Operational Period)' },
            { value: 'Upcoming', label: 'Upcoming (Advance Budgeting)' },
            { value: 'Closed', label: 'Closed (Audited & Archived)' },
          ]}
          required
        />

        <Input
          label="Description / Fiscal Notes"
          name="description"
          placeholder="e.g. Annual capital expenditure & maintenance cycle"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        />

        <p className="text-[11.5px] text-ink-muted pt-1">
          Changes save automatically on this device and sync whenever you run Cloud Sync.
        </p>
      </form>
    </Modal>
  );
}
