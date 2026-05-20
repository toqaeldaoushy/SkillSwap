import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  getMyTasks,
  updateTask,
  deleteTask,
  getMyPostedTasks,
  getTaskApplications,
  closeTask,
} from '../controllers/tasks.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

// Static-segment routes MUST come before /:id to avoid param conflicts
router.get('/my', getMyTasks);
router.get('/posted', getMyPostedTasks);
router.get('/', getTasks);
router.get('/:id', getTaskById);
router.get('/:id/applications', getTaskApplications);
router.post('/', createTask);
router.patch('/:id', updateTask);
router.patch('/:id/close', closeTask);
router.delete('/:id', deleteTask);

export default router;
