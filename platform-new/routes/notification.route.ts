import { Router } from 'express';
import { authenticate } from '../middleware'; // adjust path
import * as notificationController from '../controller/notification';

const router = Router();

router.use(authenticate);

router.post('/register-token', notificationController.registerToken);
router.get('/', notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllAsRead);
router.patch('/:id/read', notificationController.markAsRead);

export default router;
