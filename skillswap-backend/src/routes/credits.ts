import { Router } from 'express';
import {
  getWallet,
  getTransactionHistory,
  getTransactionById,
  getCreditPacks,
  awardMonthlyCredits,
} from '../controllers/credits.controller';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/adminAuth';

const router = Router();

router.get('/packs', getCreditPacks);
router.post('/award-monthly', requireAdmin, awardMonthlyCredits);

router.get('/wallet', requireAuth, getWallet);
router.get('/transactions', requireAuth, getTransactionHistory);
router.get('/transactions/:id', requireAuth, getTransactionById);

export default router;
