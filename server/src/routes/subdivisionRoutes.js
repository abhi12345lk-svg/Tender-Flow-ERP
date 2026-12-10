import express from 'express';
import {
  getSubdivisions,
  getSubdivisionById,
  createSubdivision,
  updateSubdivision,
  deleteSubdivision,
} from '../controllers/subdivisionController.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import {
  subdivisionCreateSchema,
  subdivisionUpdateSchema,
} from '../validators/subdivisionValidator.js';

const router = express.Router();

router.get('/', getSubdivisions);
router.get('/:id', getSubdivisionById);
router.post('/', requireRole('Admin', 'Executive Engineer'), validate(subdivisionCreateSchema), createSubdivision);
router.put('/:id', requireRole('Admin', 'Executive Engineer'), validate(subdivisionUpdateSchema), updateSubdivision);
router.patch('/:id', requireRole('Admin', 'Executive Engineer'), validate(subdivisionUpdateSchema), updateSubdivision);
router.delete('/:id', requireRole('Admin'), deleteSubdivision);

export default router;
