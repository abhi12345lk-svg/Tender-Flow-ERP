import express from 'express';
import {
  getFinancialYears,
  getFinancialYearById,
  createFinancialYear,
  updateFinancialYear,
  deleteFinancialYear,
  setActiveFinancialYear,
} from '../controllers/financialYearController.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import {
  financialYearCreateSchema,
  financialYearUpdateSchema,
} from '../validators/financialYearValidator.js';

const router = express.Router();

router.get('/', getFinancialYears);
router.get('/:id', getFinancialYearById);
router.post('/', requireRole('Admin', 'Executive Engineer'), validate(financialYearCreateSchema), createFinancialYear);
router.put('/:id', requireRole('Admin', 'Executive Engineer'), validate(financialYearUpdateSchema), updateFinancialYear);
router.patch('/:id', requireRole('Admin', 'Executive Engineer'), validate(financialYearUpdateSchema), updateFinancialYear);
router.delete('/:id', requireRole('Admin'), deleteFinancialYear);
router.patch('/:id/set-active', requireRole('Admin', 'Executive Engineer'), setActiveFinancialYear);

export default router;
