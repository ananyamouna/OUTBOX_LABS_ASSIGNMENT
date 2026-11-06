import { Router } from 'express';
import { StatsController } from '../controllers/statsController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/dashboard', StatsController.getDashboardStats);

export default router;
