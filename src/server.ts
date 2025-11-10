import "reflect-metadata";
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { initializeDatabase } from './data-source';
import syncRoutes from './routes/syncRoutes';
import ownerRoutes from './routes/ownerRoutes';
import ownerSalesRoutes from './routes/ownerSalesRoutes';
import ownerServicesRoutes from './routes/ownerServicesRoutes';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Start server
const startServer = async () => {
  try {
    // Initialize database first
    await initializeDatabase();
    console.log('✅ Database connected successfully');

    // Health check
    app.get('/api/health', (_req, res) => {
      res.json({ 
        success: true, 
        message: 'Cloud POS API is running', 
        timestamp: new Date().toISOString() 
      });
    });

    // API welcome
    app.get('/api', (_req, res) => {
      res.json({
        success: true,
        message: 'Cloud POS Sync API',
        version: '1.0.0',
        endpoints: {
          health: '/api/health',
          sync: {
            pull: '/api/sync/pull',
            status: '/api/sync/status/:pharmacy_id'
          },
          owner: {
            dashboard: '/api/owner/dashboard',
            sales: '/api/owner/sales',
            services: '/api/owner/services'
          }
        }
      });
    });

    // ✅ ADD SYNC ROUTES HERE (after health checks, before 404)
    app.use('/api/sync', syncRoutes);
    app.use('/api/owner', ownerRoutes);
    app.use('/api/owner/sales', ownerSalesRoutes);
    app.use('/api/owner/services', ownerServicesRoutes);


    // Root handler
    app.get('/', (_req, res) => {
      res.redirect('/api');
    });

    // 404 handler for all other routes
    app.use((req, res) => {
      if (req.originalUrl.startsWith('/api/')) {
        // API 404
        res.status(404).json({
          success: false,
          error: 'API endpoint not found',
          path: req.originalUrl
        });
      } else {
        // General 404 - redirect to API
        res.redirect('/api');
      }
    });

    // Error handling middleware
    app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('Error:', err);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    });

    // Start Express server
    app.listen(PORT, () => {
      console.log('🚀 Cloud POS API Server Started!');
      console.log(`📍 Port: ${PORT}`);
      console.log(`📊 Database: SQLite`);
      console.log(`🕒 Time: ${new Date().toLocaleString()}`);
      console.log(`🔗 Health: http://localhost:${PORT}/api/health`);
      console.log(`🔗 API Base: http://localhost:${PORT}/api`);
      console.log(`🔄 Sync Pull: http://localhost:${PORT}/api/sync/pull`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🔄 Shutting down server gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🔄 Shutting down server gracefully...');
  process.exit(0);
});

startServer();