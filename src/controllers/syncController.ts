import { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Sale, SaleItem, Service, ServiceSale, Product, Customer, SyncLog } from '../entities';

export class SyncController {
  // MANUAL SYNC ENDPOINT - POS app PUSHES data to cloud
  static async manualSync(req: Request, res: Response) {
    const syncLogRepo = AppDataSource.getRepository(SyncLog);
    
    try {
      const { pharmacy_id, data } = req.body;

      if (!pharmacy_id || !data) {
        return res.status(400).json({
          success: false,
          error: 'Pharmacy ID and data are required'
        });
      }

      console.log(`🔄 Manual sync started for pharmacy: ${pharmacy_id}`);
      
      let processed = 0;
      const errors: string[] = [];

      // Process sales data from POS app
      if (data.sales && data.sales.length > 0) {
        try {
          await AppDataSource.getRepository(Sale).save(data.sales);
          processed += data.sales.length;
          console.log(`✅ Processed ${data.sales.length} sales`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Sales: ${errorMsg}`);
          console.error('❌ Sales sync error:', errorMsg);
        }
      }

      // Process sale items
      if (data.sale_items && data.sale_items.length > 0) {
        try {
          await AppDataSource.getRepository(SaleItem).save(data.sale_items);
          processed += data.sale_items.length;
          console.log(`✅ Processed ${data.sale_items.length} sale items`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Sale items: ${errorMsg}`);
        }
      }

      // Process services
      if (data.services && data.services.length > 0) {
        try {
          await AppDataSource.getRepository(Service).save(data.services);
          processed += data.services.length;
          console.log(`✅ Processed ${data.services.length} services`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Services: ${errorMsg}`);
        }
      }

      // Process service sales
      if (data.service_sales && data.service_sales.length > 0) {
        try {
          await AppDataSource.getRepository(ServiceSale).save(data.service_sales);
          processed += data.service_sales.length;
          console.log(`✅ Processed ${data.service_sales.length} service sales`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Service sales: ${errorMsg}`);
        }
      }

      // Process products
      if (data.products && data.products.length > 0) {
        try {
          await AppDataSource.getRepository(Product).save(data.products);
          processed += data.products.length;
          console.log(`✅ Processed ${data.products.length} products`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Products: ${errorMsg}`);
        }
      }

      // Process customers
      if (data.customers && data.customers.length > 0) {
        try {
          await AppDataSource.getRepository(Customer).save(data.customers);
          processed += data.customers.length;
          console.log(`✅ Processed ${data.customers.length} customers`);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Customers: ${errorMsg}`);
        }
      }

      // Log the sync - EXACTLY matches your SyncLog entity
      const syncLog = syncLogRepo.create({
        pharmacyId: pharmacy_id, // camelCase - matches @Column({ name: 'pharmacy_id' })
        action: 'push' as const, // 'push' | 'pull' - using 'push' for manual sync from POS
        entityType: 'sale' as const, // Use 'sale' as primary type since we're syncing sales data
        recordsCount: processed, // camelCase - matches @Column({ name: 'records_count' })
        status: errors.length === 0 ? 'success' : 'failed', // 'success' | 'failed' - no 'partial' status
        error: errors.length > 0 ? errors.join('; ') : undefined // camelCase
      });
      await syncLogRepo.save(syncLog);

      console.log(`✅ Manual sync completed for pharmacy ${pharmacy_id}: ${processed} records processed`);

      res.json({
        success: true,
        message: 'Sync completed successfully',
        processed,
        errors: errors.length > 0 ? errors : undefined,
        summary: {
          sales: data.sales?.length || 0,
          sale_items: data.sale_items?.length || 0,
          services: data.services?.length || 0,
          service_sales: data.service_sales?.length || 0,
          products: data.products?.length || 0,
          customers: data.customers?.length || 0
        }
      });

    } catch (error) {
      console.error('❌ Manual sync error:', error);
      
      // Log failed sync - EXACTLY matches your SyncLog entity
      const syncLog = syncLogRepo.create({
        pharmacyId: req.body.pharmacy_id || 'unknown',
        action: 'push' as const,
        entityType: 'sale' as const,
        recordsCount: 0,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Sync failed'
      });
      await syncLogRepo.save(syncLog);

      res.status(500).json({
        success: false,
        error: 'Failed to process sync data'
      });
    }
  }

  // Get sync status for progress tracking
  static async getSyncStatus(req: Request, res: Response) {
    try {
      const pharmacy_id = req.query.pharmacy_id as string;
      const syncLogRepo = AppDataSource.getRepository(SyncLog);

      if (!pharmacy_id) {
        return res.status(400).json({
          success: false,
          error: 'Pharmacy ID is required'
        });
      }

      // Get latest sync for this pharmacy - EXACTLY matches your SyncLog entity
      const latestSync = await syncLogRepo.findOne({
        where: { pharmacyId: pharmacy_id }, // camelCase
        order: { createdAt: 'DESC' } // camelCase - matches @CreateDateColumn({ name: 'created_at' })
      });

      const syncState = {
        last_sync: latestSync?.createdAt || null, // camelCase
        is_syncing: false, // Manual sync so always false when checking status
        status: latestSync?.status || 'never_synced',
        records_count: latestSync?.recordsCount || 0, // camelCase
        error: latestSync?.error || null // camelCase
      };

      res.json({
        success: true,
        data: syncState
      });

    } catch (error) {
      console.error('Sync status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get sync status'
      });
    }
  }
}