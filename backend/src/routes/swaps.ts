import { Router } from 'express';
import {
  applyToTask,
  acceptSwap,
  submitDeliverable,
  confirmCompletion,
  cancelSwap,
  getMySwaps,
  getSwapById,
} from '../controllers/swaps.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.post('/apply', applyToTask);
router.get('/my', getMySwaps);
router.get('/:id', getSwapById);
router.patch('/:id/accept', acceptSwap);
router.patch('/:id/complete', confirmCompletion);
router.patch('/:id/cancel', cancelSwap);
router.post('/:id/deliverable', submitDeliverable);

export default router;
