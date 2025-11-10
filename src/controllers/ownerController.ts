import { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Sale, SaleItem, Product, Service, ServiceSale } from '../entities';
import { Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';

export class OwnerController {
  // Get main dashboard metrics for owner
  public static async getDashboardSummary(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      console.log('📊 Fetching owner dashboard summary...');

      // Get today's date
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      // Get repositories
      const saleRepo = AppDataSource.getRepository(Sale);
      const saleItemRepo = AppDataSource.getRepository(SaleItem);
      const productRepo = AppDataSource.getRepository(Product);
      const serviceRepo = AppDataSource.getRepository(Service);
      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      // 1. Today's sales summary
      const todaySales = await saleRepo
        .createQueryBuilder('sale')
        .select('COUNT(sale.id)', 'today_orders')
        .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'today_revenue')
        .addSelect('COALESCE(SUM(sale.totalProfit), 0)', 'today_profit')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('DATE(sale.createdAt) = DATE(:today)', { today })
        .getRawOne();

      // 2. Today's service sales
      const todayServiceSales = await serviceSaleRepo
        .createQueryBuilder('service_sale')
        .select('COALESCE(SUM(service_sale.totalAmount), 0)', 'today_service_revenue')
        .addSelect('COUNT(service_sale.id)', 'today_service_orders')
        .where('service_sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('DATE(service_sale.createdAt) = DATE(:today)', { today })
        .getRawOne();

      // 3. Yesterday's revenue for percentage calculation
      const yesterdayRevenue = await saleRepo
        .createQueryBuilder('sale')
        .select('COALESCE(SUM(sale.totalAmount), 0)', 'revenue')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('DATE(sale.createdAt) = DATE(:yesterday)', { yesterday })
        .getRawOne();

      // 4. Total products and categories
      const productsSummary = await productRepo
        .createQueryBuilder('product')
        .select('COUNT(product.id)', 'total_products')
        .addSelect('COUNT(DISTINCT product.category)', 'total_categories')
        .where('product.pharmacyId = :pharmacyId', { pharmacyId })
        .getRawOne();

      // 5. Low stock count (stock <= 10)
      const lowStock = await productRepo
        .createQueryBuilder('product')
        .select('COUNT(product.id)', 'low_stock_count')
        .where('product.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('product.stock <= 10')
        .getRawOne();

      // 6. Total services
      const totalServices = await serviceRepo.count({
        where: { 
          pharmacyId,
          isActive: true 
        }
      });

      // Calculate percentage change
      const yesterdayRev = parseFloat(yesterdayRevenue?.revenue) || 0;
      const todayRev = parseFloat(todaySales?.today_revenue) || 0;
      const revenueChange = yesterdayRev > 0 
        ? ((todayRev - yesterdayRev) / yesterdayRev) * 100
        : 0;

      const summary = {
        todayRevenue: todayRev + parseFloat(todayServiceSales?.today_service_revenue || '0'),
        todayProductRevenue: todayRev,
        todayServiceRevenue: parseFloat(todayServiceSales?.today_service_revenue || '0'),
        totalProducts: parseInt(productsSummary?.total_products) || 0,
        lowStockCount: parseInt(lowStock?.low_stock_count) || 0,
        todayOrders: parseInt(todaySales?.today_orders) || 0,
        todayServiceOrders: parseInt(todayServiceSales?.today_service_orders) || 0,
        totalCategories: parseInt(productsSummary?.total_categories) || 0,
        totalServices: totalServices,
        revenueChange: Math.round(revenueChange * 100) / 100,
        todayProfit: parseFloat(todaySales?.today_profit) || 0,
        pharmacyId: pharmacyId
      };

      console.log(`✅ Owner dashboard summary for pharmacy ${pharmacyId}:`, summary);

      res.json({
        success: true,
        data: summary
      });

    } catch (error) {
      console.error('❌ Error fetching owner dashboard summary:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch dashboard summary'
      });
    }
  }

  // Get sales trend data for charts
  public static async getSalesTrend(req: Request, res: Response): Promise<void> {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      
      console.log(`📈 Fetching sales trend for last ${days} days for pharmacy ${pharmacyId}...`);

      const saleRepo = AppDataSource.getRepository(Sale);
      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      // Generate date range for the last X days
      const dateRange = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dateRange.push(date.toISOString().split('T')[0]);
      }

      // Get product sales data for each day
      const productSalesData = await saleRepo
        .createQueryBuilder('sale')
        .select('DATE(sale.createdAt)', 'date')
        .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'revenue')
        .addSelect('COALESCE(SUM(sale.totalProfit), 0)', 'profit')
        .addSelect('COUNT(sale.id)', 'orders')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('sale.createdAt >= DATE(:startDate)', { 
          startDate: new Date(Date.now() - (days * 24 * 60 * 60 * 1000)) 
        })
        .groupBy('DATE(sale.createdAt)')
        .orderBy('date', 'ASC')
        .getRawMany();

      // Get service sales data for each day
      const serviceSalesData = await serviceSaleRepo
        .createQueryBuilder('service_sale')
        .select('DATE(service_sale.createdAt)', 'date')
        .addSelect('COALESCE(SUM(service_sale.totalAmount), 0)', 'service_revenue')
        .addSelect('COUNT(service_sale.id)', 'service_orders')
        .where('service_sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('service_sale.createdAt >= DATE(:startDate)', { 
          startDate: new Date(Date.now() - (days * 24 * 60 * 60 * 1000)) 
        })
        .groupBy('DATE(service_sale.createdAt)')
        .orderBy('date', 'ASC')
        .getRawMany();

      // Format the response to include all dates
      const formattedData = dateRange.map(date => {
        const productDayData = productSalesData.find(s => s.date === date);
        const serviceDayData = serviceSalesData.find(s => s.date === date);
        
        return {
          date,
          revenue: (parseFloat(productDayData?.revenue) || 0) + (parseFloat(serviceDayData?.service_revenue) || 0),
          product_revenue: parseFloat(productDayData?.revenue) || 0,
          service_revenue: parseFloat(serviceDayData?.service_revenue) || 0,
          profit: parseFloat(productDayData?.profit) || 0,
          orders: parseInt(productDayData?.orders) || 0,
          service_orders: parseInt(serviceDayData?.service_orders) || 0
        };
      });

      const response = {
        labels: formattedData.map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }),
        revenue: formattedData.map(d => d.revenue),
        product_revenue: formattedData.map(d => d.product_revenue),
        service_revenue: formattedData.map(d => d.service_revenue),
        profit: formattedData.map(d => d.profit),
        orders: formattedData.map(d => d.orders),
        service_orders: formattedData.map(d => d.service_orders),
        pharmacyId: pharmacyId
      };

      console.log(`✅ Sales trend data for pharmacy ${pharmacyId}`);

      res.json({
        success: true,
        data: response
      });

    } catch (error) {
      console.error('❌ Error fetching sales trend:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sales trend data'
      });
    }
  }

  // Get recent sales (both product and service sales)
  public static async getRecentSales(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      
      console.log(`🔄 Fetching last ${limit} recent sales for pharmacy ${pharmacyId}...`);

      const saleRepo = AppDataSource.getRepository(Sale);
      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      // Get recent product sales
      const recentProductSales = await saleRepo.find({
        where: { pharmacyId },
        order: { createdAt: 'DESC' },
        take: limit,
        relations: ['saleItems']
      });

      // Get recent service sales
      const recentServiceSales = await serviceSaleRepo.find({
        where: { pharmacyId },
        order: { createdAt: 'DESC' },
        take: limit,
        relations: ['service']
      });

      // Combine and format the response
      const combinedSales = [
        ...recentProductSales.map(sale => ({
          id: sale.id,
          type: 'product' as const,
          total_amount: sale.totalAmount,
          payment_method: sale.paymentMethod,
          created_at: sale.createdAt,
          items_count: sale.saleItems?.length || 0,
          items: sale.saleItems?.map(item => ({
            product_id: item.productId,
            quantity: item.quantity,
            unit_price: item.unitSellPrice
          }))
        })),
        ...recentServiceSales.map(sale => ({
          id: sale.id,
          type: 'service' as const,
          total_amount: sale.totalAmount,
          payment_method: 'service', // Service sales don't have payment method in your schema
          created_at: sale.createdAt,
          items_count: sale.quantity,
          service_name: sale.service?.name,
          served_by: sale.servedBy
        }))
      ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
       .slice(0, limit);

      console.log(`✅ Recent sales for pharmacy ${pharmacyId}: ${combinedSales.length} records`);

      res.json({
        success: true,
        data: combinedSales
      });

    } catch (error) {
      console.error('❌ Error fetching recent sales:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch recent sales'
      });
    }
  }

  // Get low stock products
  public static async getLowStockProducts(req: Request, res: Response): Promise<void> {
    try {
      const threshold = parseInt(req.query.threshold as string) || 10;
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      
      console.log(`⚠️ Fetching low stock products (stock <= ${threshold}) for pharmacy ${pharmacyId}...`);

      const productRepo = AppDataSource.getRepository(Product);

      const lowStockProducts = await productRepo.find({
        where: { 
          pharmacyId,
          stock: LessThanOrEqual(threshold)
        },
        order: { stock: 'ASC' },
        take: 20
      });

      const response = lowStockProducts.map(product => ({
        id: product.id,
        name: product.name,
        stock: product.stock,
        category: product.category,
        sell_price: product.sellPrice,
        buy_price: product.buyPrice
      }));

      console.log(`✅ Low stock products for pharmacy ${pharmacyId}: ${response.length} products`);

      res.json({
        success: true,
        data: response
      });

    } catch (error) {
      console.error('❌ Error fetching low stock products:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch low stock products'
      });
    }
  }
}