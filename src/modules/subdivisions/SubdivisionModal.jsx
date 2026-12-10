import React, { useState, useEffect } from 'react';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useApp } from '../../context/AppContext';

export default function SubdivisionModal({ isOpen, onClose, onSave, editingSubdivision }) {
  const { subdivisions = [] } = useApp();

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    inCharge: '',
    location: '',
    status: 'Active',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingSubdivision) {
      setFormData({
        name: editingSubdivision.name || '',
        code: editingSubdivision.code || '',
        inCharge: editingSubdivision.inCharge || '',
        location: editingSubdivision.location || '',
        status: editingSubdivision.status || 'Active',
      });
    } else {
      setFormData({
        name: '',
        code: '',
        inCharge: '',
        location: '',
        status: 'Active',
      });
    }
    setErrors({});
  }, [editingSubdivision, isOpen]);

  const validate = () => {
    const errs = {};
    const name = formData.name.trim();
    const code = formData.code.trim();
    const editingId = editingSubdivision?.id || editingSubdivision?._id;

    if (!name) {
      errs.name = 'Business Unit / Subdivision Name is required';
    } else {
      const dupName = subdivisions.find(
        (s) =>
          String(s.name || '').trim().toLowerCase() === name.toLowerCase() &&
          (s.id || s._id) !== editingId
      );
      if (dupName) {
        errs.name = `Business Unit "${name}" already exists`;
      }
    }

    if (!code) {
      errs.code = 'Unique Unit Code is required (e.g. UNIT-01)';
    } else {
      const dupCode = subdivisions.find(
        (s) =>
          String(s.code || '').trim().toLowerCase() === code.toLowerCase() &&
          (s.id || s._id) !== editingId
      );
      if (dupCode) {
        errs.code = `Unit Code "${code}" is already assigned to "${dupCode.name}"`;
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
      name: formData.name.trim(),
      code: formData.code.trim(),
      inCharge: formData.inCharge.trim(),
      location: formData.location.trim(),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingSubdivision ? 'Edit Business Unit' : 'Add Business Unit / Subdivision'}
      subtitle="Define organizational operating unit for Work Order and Billing routing"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="w-full sm:w-auto shadow-sm">
            {editingSubdivision ? 'Save Changes' : 'Create Business Unit'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Business Unit Name"
          name="name"
          placeholder="Enter business unit name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          error={errors.name}
          helperText="Operational unit name"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Unit Code"
            name="code"
            placeholder="e.g. UNIT-01"
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
            required
            error={errors.code}
            helperText="Unique internal reference code"
          />

          <Select
            label="Status"
            name="status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />
        </div>

        <Input
          label="Unit Lead / In-Charge"
          name="inCharge"
          placeholder="Enter lead or manager name"
          value={formData.inCharge}
          onChange={(e) => setFormData({ ...formData, inCharge: e.target.value })}
          helperText="Responsible operations lead"
        />

        <Input
          label="Office Location / Site Campus"
          name="location"
          placeholder="Enter office or site location"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
        />
      </form>
    </Modal>
  );
}
