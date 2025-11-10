import { Request, Response } from 'express';
import { AppDataSource } from '../data-source';
import { Sale, SaleItem, Product } from '../entities';
import { Between, Like } from 'typeorm';

export class OwnerSalesController {
  // Get all sales with pagination and filtering
  public static async getSales(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = (page - 1) * limit;

      console.log(`📊 Fetching sales for pharmacy ${pharmacyId}, page ${page}`);

      const saleRepo = AppDataSource.getRepository(Sale);

      // Build query with filters
      const where: any = { pharmacyId };
      
      // Date range filter
      if (req.query.startDate && req.query.endDate) {
        where.createdAt = Between(
          new Date(req.query.startDate as string),
          new Date(req.query.endDate as string)
        );
      }

      // Payment method filter
      if (req.query.payment_method) {
        where.paymentMethod = req.query.payment_method;
      }

      // Get sales with items count
      const [sales, total] = await saleRepo.findAndCount({
        where,
        relations: ['saleItems'],
        order: { createdAt: 'DESC' },
        skip: offset,
        take: limit
      });

      // Get sale items with product names
      const salesWithDetails = await Promise.all(
        sales.map(async (sale) => {
          const saleItems = await AppDataSource.getRepository(SaleItem)
            .createQueryBuilder('saleItem')
            .leftJoinAndSelect('saleItem.product', 'product')
            .where('saleItem.saleId = :saleId', { saleId: sale.id })
            .andWhere('saleItem.pharmacyId = :pharmacyId', { pharmacyId })
            .getMany();

          return {
            id: sale.id,
            total_amount: sale.totalAmount,
            total_profit: sale.totalProfit,
            payment_method: sale.paymentMethod,
            status: sale.status,
            created_at: sale.createdAt,
            items_count: saleItems.length,
            items: saleItems.map(item => ({
              id: item.id,
              product_id: item.productId,
              product_name: item.product?.name || 'Unknown Product',
              quantity: item.quantity,
              unit_sell_price: item.unitSellPrice,
              unit_buy_price: item.unitBuyPrice,
              total_sell_price: item.totalSellPrice,
              item_profit: item.itemProfit
            }))
          };
        })
      );

      res.json({
        success: true,
        data: salesWithDetails,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('❌ Error fetching sales:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sales'
      });
    }
  }

  // Get sale by ID with full details
  public static async getSaleById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';

      console.log(`🔍 Fetching sale ${id} for pharmacy ${pharmacyId}`);

      const saleRepo = AppDataSource.getRepository(Sale);
      
      const sale = await saleRepo.findOne({
        where: { id, pharmacyId },
        relations: ['saleItems']
      });

      if (!sale) {
        res.status(404).json({
          success: false,
          error: 'Sale not found'
        });
        return;
      }

      // Get sale items with product details
      const saleItems = await AppDataSource.getRepository(SaleItem)
        .createQueryBuilder('saleItem')
        .leftJoinAndSelect('saleItem.product', 'product')
        .where('saleItem.saleId = :saleId', { saleId: id })
        .andWhere('saleItem.pharmacyId = :pharmacyId', { pharmacyId })
        .getMany();

      const saleWithDetails = {
        id: sale.id,
        total_amount: sale.totalAmount,
        total_profit: sale.totalProfit,
        payment_method: sale.paymentMethod,
        status: sale.status,
        created_at: sale.createdAt,
        items: saleItems.map(item => ({
          id: item.id,
          product_id: item.productId,
          product_name: item.product?.name || 'Unknown Product',
          quantity: item.quantity,
          unit_sell_price: item.unitSellPrice,
          unit_buy_price: item.unitBuyPrice,
          total_sell_price: item.totalSellPrice,
          item_profit: item.itemProfit
        }))
      };

      res.json({
        success: true,
        data: saleWithDetails
      });

    } catch (error) {
      console.error('❌ Error fetching sale:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sale'
      });
    }
  }

  // Get today's sales with summary
  public static async getTodaySales(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      
      console.log(`📅 Fetching today's sales for pharmacy ${pharmacyId}`);

      const saleRepo = AppDataSource.getRepository(Sale);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Get today's sales
      const todaySales = await saleRepo.find({
        where: {
          pharmacyId,
          createdAt: Between(today, tomorrow)
        },
        order: { createdAt: 'DESC' }
      });

      // Get today's summary
      const todaySummary = await saleRepo
        .createQueryBuilder('sale')
        .select('COUNT(sale.id)', 'total_sales')
        .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'total_amount')
        .addSelect('COALESCE(SUM(sale.totalProfit), 0)', 'total_profit')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('sale.createdAt BETWEEN :start AND :end', {
          start: today,
          end: tomorrow
        })
        .getRawOne();

      res.json({
        success: true,
        data: {
          sales: todaySales,
          summary: {
            totalSales: parseInt(todaySummary?.total_sales) || 0,
            totalAmount: parseFloat(todaySummary?.total_amount) || 0,
            totalProfit: parseFloat(todaySummary?.total_profit) || 0
          },
          pharmacyId
        }
      });

    } catch (error) {
      console.error('❌ Error fetching today sales:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch today sales'
      });
    }
  }

  // Get sales by date range
  public static async getSalesByDateRange(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        res.status(400).json({
          success: false,
          error: 'Start date and end date are required'
        });
        return;
      }

      console.log(`📅 Fetching sales from ${startDate} to ${endDate} for pharmacy ${pharmacyId}`);

      const saleRepo = AppDataSource.getRepository(Sale);

      const sales = await saleRepo.find({
        where: {
          pharmacyId,
          createdAt: Between(
            new Date(startDate as string),
            new Date(endDate as string)
          )
        },
        relations: ['saleItems'],
        order: { createdAt: 'DESC' }
      });

      // Get summary for the date range
      const rangeSummary = await saleRepo
        .createQueryBuilder('sale')
        .select('COUNT(sale.id)', 'total_sales')
        .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'total_amount')
        .addSelect('COALESCE(SUM(sale.totalProfit), 0)', 'total_profit')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('sale.createdAt BETWEEN :start AND :end', {
          start: new Date(startDate as string),
          end: new Date(endDate as string)
        })
        .getRawOne();

      const salesWithDetails = await Promise.all(
        sales.map(async (sale) => {
          const saleItems = await AppDataSource.getRepository(SaleItem)
            .createQueryBuilder('saleItem')
            .leftJoinAndSelect('saleItem.product', 'product')
            .where('saleItem.saleId = :saleId', { saleId: sale.id })
            .andWhere('saleItem.pharmacyId = :pharmacyId', { pharmacyId })
            .getMany();

          return {
            ...sale,
            items: saleItems.map(item => ({
              ...item,
              product_name: item.product?.name || 'Unknown Product'
            }))
          };
        })
      );

      res.json({
        success: true,
        data: {
          sales: salesWithDetails,
          summary: {
            totalSales: parseInt(rangeSummary?.total_sales) || 0,
            totalAmount: parseFloat(rangeSummary?.total_amount) || 0,
            totalProfit: parseFloat(rangeSummary?.total_profit) || 0
          }
        }
      });

    } catch (error) {
      console.error('❌ Error fetching sales by date range:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sales by date range'
      });
    }
  }

  // Get sales statistics
  public static async getSalesStats(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      const { period = 'month' } = req.query; // day, week, month, year

      console.log(`📈 Fetching sales stats for period ${period} for pharmacy ${pharmacyId}`);

      const saleRepo = AppDataSource.getRepository(Sale);

      let dateFilter = '';
      switch (period) {
        case 'day':
          dateFilter = "DATE('now')";
          break;
        case 'week':
          dateFilter = "DATE('now', '-7 days')";
          break;
        case 'month':
          dateFilter = "DATE('now', '-1 month')";
          break;
        case 'year':
          dateFilter = "DATE('now', '-1 year')";
          break;
        default:
          dateFilter = "DATE('now', '-1 month')";
      }

      const stats = await saleRepo
        .createQueryBuilder('sale')
        .select('COUNT(sale.id)', 'total_orders')
        .addSelect('COALESCE(SUM(sale.totalAmount), 0)', 'total_revenue')
        .addSelect('COALESCE(SUM(sale.totalProfit), 0)', 'total_profit')
        .addSelect('AVG(sale.totalAmount)', 'average_order_value')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere(`DATE(sale.createdAt) >= ${dateFilter}`)
        .getRawOne();

      // Get payment method distribution
      const paymentStats = await saleRepo
        .createQueryBuilder('sale')
        .select('sale.paymentMethod', 'payment_method')
        .addSelect('COUNT(sale.id)', 'count')
        .addSelect('SUM(sale.totalAmount)', 'amount')
        .where('sale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere(`DATE(sale.createdAt) >= ${dateFilter}`)
        .groupBy('sale.paymentMethod')
        .getRawMany();

      res.json({
        success: true,
        data: {
          period,
          summary: {
            totalOrders: parseInt(stats?.total_orders) || 0,
            totalRevenue: parseFloat(stats?.total_revenue) || 0,
            totalProfit: parseFloat(stats?.total_profit) || 0,
            averageOrderValue: parseFloat(stats?.average_order_value) || 0
          },
          paymentMethods: paymentStats.map(p => ({
            method: p.payment_method,
            count: parseInt(p.count),
            amount: parseFloat(p.amount)
          }))
        }
      });

    } catch (error) {
      console.error('❌ Error fetching sales stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sales statistics'
      });
    }
  }
}