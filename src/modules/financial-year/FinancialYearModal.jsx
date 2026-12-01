import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';

export default function FinancialYearModal({ isOpen, onClose, onSave, editingFy }) {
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
      const currentYear = new Date().getFullYear();
      setFormData({
        label: `${currentYear}-${currentYear + 1}`,
        startDate: `${currentYear}-04-01`,
        endDate: `${currentYear + 1}-03-31`,
        status: 'Upcoming',
        description: '',
      });
    }
    setErrors({});
  }, [editingFy, isOpen]);

  const validate = () => {
    const errs = {};
    if (!formData.label.trim()) {
      errs.label = 'Financial Year label is required (e.g. 2024-2025)';
    } else if (!/^\d{4}-\d{4}$/.test(formData.label.trim())) {
      errs.label = 'Format must be YYYY-YYYY (e.g. 2024-2025)';
    }

    if (!formData.startDate) {
      errs.startDate = 'Start date is required';
    }

    if (!formData.endDate) {
      errs.endDate = 'End date is required';
    } else if (formData.startDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
      errs.endDate = 'End date must be strictly after Start date';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(formData);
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
          onChange={(e) => setFormData({ ...formData, label: e.target.value })}
          required
          error={errors.label}
          helperText="Format: YYYY-YYYY"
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
