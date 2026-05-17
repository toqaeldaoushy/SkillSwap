import { Router } from 'express';
import {
  submitReview,
  getReviewsForUser,
  getReviewsByUser,
  getSwapReviews,
  getMyReviews,
} from '../controllers/reviews.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/user/:userId', getReviewsForUser);
router.get('/by/:userId', getReviewsByUser);

router.post('/', requireAuth, submitReview);
router.get('/my', requireAuth, getMyReviews);
router.get('/swap/:swapId', requireAuth, getSwapReviews);

export default router;
