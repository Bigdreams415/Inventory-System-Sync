import { Router } from 'express';
import { SyncController } from '../controllers/syncController';
import { authenticateApiKey } from '../middleware/auth';

const router = Router();

// All sync routes require API key authentication
router.use(authenticateApiKey);

// POST /api/sync/manual - POS app PUSHES data to cloud (Cashier clicks sync button)
router.post('/manual', SyncController.manualSync);

// GET /api/sync/status - Check sync status for progress bar
router.get('/status', SyncController.getSyncStatus);

// NO PULL ROUTE NEEDED - Cloud doesn't send data to POS apps

export default router;