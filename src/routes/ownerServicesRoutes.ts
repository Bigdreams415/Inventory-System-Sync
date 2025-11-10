import { Router } from 'express';
import { OwnerServicesController } from '../controllers/ownerServicesController';
import { authenticateOwner } from '../middleware/auth';

const router = Router();

// All services routes require owner authentication
router.use(authenticateOwner);

// GET /api/owner/services - Get all services with stats
router.get('/', OwnerServicesController.getServices);

// GET /api/owner/services/stats - Get service statistics
router.get('/stats', OwnerServicesController.getServiceStats);

// GET /api/owner/services/sales - Get service sales history
router.get('/sales', OwnerServicesController.getServiceSales);

// GET /api/owner/services/sales/today - Get today's service sales
router.get('/sales/today', OwnerServicesController.getTodayServiceSales);

export default router;