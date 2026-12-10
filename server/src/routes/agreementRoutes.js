import express from 'express';
import {
  getAgreements,
  getAgreementById,
  createAgreement,
  updateAgreement,
  deleteAgreement,
  downloadAgreementDocx,
} from '../controllers/agreementController.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import {
  agreementCreateSchema,
  agreementUpdateSchema,
} from '../validators/agreementValidator.js';

const router = express.Router();

router.get('/', getAgreements);
router.get('/:id', getAgreementById);
router.get('/:id/docx', downloadAgreementDocx);
router.post('/', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(agreementCreateSchema), createAgreement);
router.put('/:id', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(agreementUpdateSchema), updateAgreement);
router.patch('/:id', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(agreementUpdateSchema), updateAgreement);
router.delete('/:id', requireRole('Admin', 'Executive Engineer'), deleteAgreement);

export default router;
