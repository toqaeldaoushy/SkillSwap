import { Router } from 'express';
import {
  searchUsers,
  getUserById,
  getUserTasks,
  getUserReviews,
  getUserStats,
} from '../controllers/users.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/search', requireAuth, searchUsers);
router.get('/:id', getUserById);
router.get('/:id/tasks', getUserTasks);
router.get('/:id/reviews', getUserReviews);
router.get('/:id/stats', getUserStats);

export default router;
