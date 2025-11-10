import { Router } from 'express';
import { OwnerController } from '../controllers/ownerController';
import { authenticateOwner } from '../middleware/auth';

const router = Router();

// All owner routes require authentication
router.use(authenticateOwner);

// GET /api/owner/dashboard - Get main dashboard metrics
router.get('/dashboard', OwnerController.getDashboardSummary);

// GET /api/owner/sales-trend - Get sales trend data for charts
router.get('/sales-trend', OwnerController.getSalesTrend);

// GET /api/owner/recent-sales - Get recent sales (both product and service)
router.get('/recent-sales', OwnerController.getRecentSales);

// GET /api/owner/low-stock - Get low stock products
router.get('/low-stock', OwnerController.getLowStockProducts);

export default router;