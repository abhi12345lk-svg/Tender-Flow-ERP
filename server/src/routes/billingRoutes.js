import express from 'express';
import {
  getBillingList,
  getBillingById,
  createBilling,
  updateBilling,
  deleteBilling,
} from '../controllers/billingController.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import {
  billingCreateSchema,
  billingUpdateSchema,
} from '../validators/billingValidator.js';

const router = express.Router();

router.get('/', getBillingList);
router.get('/:id', getBillingById);
router.post('/', requireRole('Admin', 'Executive Engineer', 'Divisional Accountant', 'Assistant Engineer'), validate(billingCreateSchema), createBilling);
router.put('/:id', requireRole('Admin', 'Executive Engineer', 'Divisional Accountant', 'Assistant Engineer'), validate(billingUpdateSchema), updateBilling);
router.patch('/:id', requireRole('Admin', 'Executive Engineer', 'Divisional Accountant', 'Assistant Engineer'), validate(billingUpdateSchema), updateBilling);
router.delete('/:id', requireRole('Admin', 'Executive Engineer', 'Divisional Accountant'), deleteBilling);

export default router;
