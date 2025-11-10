import { Router } from 'express';
import { OwnerSalesController } from '../controllers/ownerSalesController';
import { authenticateOwner } from '../middleware/auth';

const router = Router();

// All sales routes require owner authentication
router.use(authenticateOwner);

// GET /api/owner/sales - Get all sales with pagination
router.get('/', OwnerSalesController.getSales);

// GET /api/owner/sales/today - Get today's sales with summary
router.get('/today', OwnerSalesController.getTodaySales);

// GET /api/owner/sales/stats - Get sales statistics
router.get('/stats', OwnerSalesController.getSalesStats);

// GET /api/owner/sales/date-range - Get sales by date range
router.get('/date-range', OwnerSalesController.getSalesByDateRange);

// GET /api/owner/sales/:id - Get sale by ID with details
router.get('/:id', OwnerSalesController.getSaleById);

export default router;