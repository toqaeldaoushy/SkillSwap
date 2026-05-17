import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  getMyTasks,
  updateTask,
  deleteTask,
} from '../controllers/tasks.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/my', getMyTasks);
router.get('/', getTasks);
router.get('/:id', getTaskById);
router.post('/', createTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
