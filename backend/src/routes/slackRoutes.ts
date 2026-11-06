import { Router } from 'express';
import { SlackController } from '../controllers/slackController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

router.use(authMiddleware);

router.get('/status', SlackController.getSlackStatus);
router.post('/connect', SlackController.connectSlack);
router.post('/disconnect', SlackController.disconnectSlack);
router.post('/test', SlackController.sendTestNotification);

export default router;
