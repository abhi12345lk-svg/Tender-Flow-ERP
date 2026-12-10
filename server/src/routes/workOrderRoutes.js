import express from 'express';
import {
  getWorkOrders,
  getWorkOrderById,
  createWorkOrder,
  updateWorkOrder,
  deleteWorkOrder,
} from '../controllers/workOrderController.js';
import { validate } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';
import {
  workOrderCreateSchema,
  workOrderUpdateSchema,
} from '../validators/workOrderValidator.js';

const router = express.Router();

router.get('/', getWorkOrders);
router.get('/:id', getWorkOrderById);
router.post('/', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(workOrderCreateSchema), createWorkOrder);
router.put('/:id', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(workOrderUpdateSchema), updateWorkOrder);
router.patch('/:id', requireRole('Admin', 'Executive Engineer', 'Assistant Engineer'), validate(workOrderUpdateSchema), updateWorkOrder);
router.delete('/:id', requireRole('Admin', 'Executive Engineer'), deleteWorkOrder);

export default router;
