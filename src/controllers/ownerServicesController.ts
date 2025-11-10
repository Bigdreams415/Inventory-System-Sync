import { Request, Response } from 'express';
import { Between } from 'typeorm';
import { AppDataSource } from '../data-source';
import { Service, ServiceSale } from '../entities';

export class OwnerServicesController {
  // Get all services with stats
  public static async getServices(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      
      console.log(`🏥 Fetching services for pharmacy ${pharmacyId}`);

      const serviceRepo = AppDataSource.getRepository(Service);
      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      // Get all services
      const services = await serviceRepo.find({
        where: { pharmacyId },
        order: { createdAt: 'DESC' }
      });

      // Get service sales stats
      const serviceStats = await serviceSaleRepo
        .createQueryBuilder('serviceSale')
        .select('serviceSale.serviceId', 'service_id')
        .addSelect('COUNT(serviceSale.id)', 'sale_count')
        .addSelect('SUM(serviceSale.totalAmount)', 'total_revenue')
        .addSelect('SUM(serviceSale.quantity)', 'total_quantity')
        .where('serviceSale.pharmacyId = :pharmacyId', { pharmacyId })
        .groupBy('serviceSale.serviceId')
        .getRawMany();

      // Combine services with their stats
      const servicesWithStats = services.map(service => {
        const stats = serviceStats.find(s => s.service_id === service.id);
        return {
          id: service.id,
          name: service.name,
          category: service.category,
          description: service.description,
          price: service.price,
          duration: service.duration,
          is_active: service.isActive,
          created_at: service.createdAt,
          updated_at: service.updatedAt,
          stats: {
            sale_count: parseInt(stats?.sale_count) || 0,
            total_revenue: parseFloat(stats?.total_revenue) || 0,
            total_quantity: parseInt(stats?.total_quantity) || 0
          }
        };
      });

      res.json({
        success: true,
        data: servicesWithStats
      });

    } catch (error) {
      console.error('❌ Error fetching services:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch services'
      });
    }
  }

  // Get service statistics
  public static async getServiceStats(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';

      console.log(`📊 Fetching service stats for pharmacy ${pharmacyId}`);

      const serviceRepo = AppDataSource.getRepository(Service);
      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      // Service counts
      const serviceCounts = await serviceRepo
        .createQueryBuilder('service')
        .select('COUNT(service.id)', 'total_services')
        .addSelect('SUM(CASE WHEN service.isActive = 1 THEN 1 ELSE 0 END)', 'active_services')
        .addSelect('SUM(CASE WHEN service.isActive = 0 THEN 1 ELSE 0 END)', 'inactive_services')
        .addSelect('COUNT(DISTINCT service.category)', 'total_categories')
        .where('service.pharmacyId = :pharmacyId', { pharmacyId })
        .getRawOne();

      // Service sales summary
      const salesSummary = await serviceSaleRepo
        .createQueryBuilder('serviceSale')
        .select('COUNT(serviceSale.id)', 'total_sales')
        .addSelect('COALESCE(SUM(serviceSale.totalAmount), 0)', 'total_revenue')
        .addSelect('COALESCE(SUM(serviceSale.quantity), 0)', 'total_services_sold')
        .where('serviceSale.pharmacyId = :pharmacyId', { pharmacyId })
        .getRawOne();

      // Today's service sales
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayStats = await serviceSaleRepo
        .createQueryBuilder('serviceSale')
        .select('COUNT(serviceSale.id)', 'today_sales')
        .addSelect('COALESCE(SUM(serviceSale.totalAmount), 0)', 'today_revenue')
        .where('serviceSale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('serviceSale.createdAt BETWEEN :start AND :end', {
          start: today,
          end: tomorrow
        })
        .getRawOne();

      // Top performing services
      const topServices = await serviceSaleRepo
        .createQueryBuilder('serviceSale')
        .select('service.name', 'service_name')
        .addSelect('service.category', 'category')
        .addSelect('COUNT(serviceSale.id)', 'sale_count')
        .addSelect('SUM(serviceSale.totalAmount)', 'total_revenue')
        .addSelect('SUM(serviceSale.quantity)', 'total_quantity')
        .leftJoin('serviceSale.service', 'service')
        .where('serviceSale.pharmacyId = :pharmacyId', { pharmacyId })
        .groupBy('serviceSale.serviceId')
        .orderBy('total_revenue', 'DESC')
        .limit(5)
        .getRawMany();

      res.json({
        success: true,
        data: {
          summary: {
            total_services: parseInt(serviceCounts?.total_services) || 0,
            active_services: parseInt(serviceCounts?.active_services) || 0,
            inactive_services: parseInt(serviceCounts?.inactive_services) || 0,
            total_categories: parseInt(serviceCounts?.total_categories) || 0,
            total_sales: parseInt(salesSummary?.total_sales) || 0,
            total_revenue: parseFloat(salesSummary?.total_revenue) || 0,
            total_services_sold: parseInt(salesSummary?.total_services_sold) || 0,
            today_sales: parseInt(todayStats?.today_sales) || 0,
            today_revenue: parseFloat(todayStats?.today_revenue) || 0
          },
          top_services: topServices.map(service => ({
            service_name: service.service_name,
            category: service.category,
            sale_count: parseInt(service.sale_count),
            total_revenue: parseFloat(service.total_revenue),
            total_quantity: parseInt(service.total_quantity)
          }))
        }
      });

    } catch (error) {
      console.error('❌ Error fetching service stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch service statistics'
      });
    }
  }

  // Get service sales history
  public static async getServiceSales(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = (page - 1) * limit;

      console.log(`💰 Fetching service sales for pharmacy ${pharmacyId}, page ${page}`);

      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);

      const [serviceSales, total] = await serviceSaleRepo.findAndCount({
        where: { pharmacyId },
        relations: ['service'],
        order: { createdAt: 'DESC' },
        skip: offset,
        take: limit
      });

      const formattedSales = serviceSales.map(sale => ({
        id: sale.id,
        service_name: sale.service?.name || 'Unknown Service',
        service_category: sale.service?.category || 'Unknown',
        quantity: sale.quantity,
        unit_price: sale.unitPrice,
        total_amount: sale.totalAmount,
        served_by: sale.servedBy,
        notes: sale.notes,
        created_at: sale.createdAt
      }));

      res.json({
        success: true,
        data: formattedSales,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('❌ Error fetching service sales:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch service sales'
      });
    }
  }

  // Get today's service sales
  public static async getTodayServiceSales(req: Request, res: Response): Promise<void> {
    try {
      const pharmacyId = req.query.pharmacy_id as string || 'pharmacy_main';

      console.log(`📅 Fetching today's service sales for pharmacy ${pharmacyId}`);

      const serviceSaleRepo = AppDataSource.getRepository(ServiceSale);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todaySales = await serviceSaleRepo.find({
        where: {
          pharmacyId,
          createdAt: Between(today, tomorrow)
        },
        relations: ['service'],
        order: { createdAt: 'DESC' }
      });

      const todaySummary = await serviceSaleRepo
        .createQueryBuilder('serviceSale')
        .select('COUNT(serviceSale.id)', 'total_sales')
        .addSelect('COALESCE(SUM(serviceSale.totalAmount), 0)', 'total_revenue')
        .addSelect('COALESCE(SUM(serviceSale.quantity), 0)', 'total_quantity')
        .where('serviceSale.pharmacyId = :pharmacyId', { pharmacyId })
        .andWhere('serviceSale.createdAt BETWEEN :start AND :end', {
          start: today,
          end: tomorrow
        })
        .getRawOne();

      const formattedSales = todaySales.map(sale => ({
        id: sale.id,
        service_name: sale.service?.name || 'Unknown Service',
        service_category: sale.service?.category || 'Unknown',
        quantity: sale.quantity,
        unit_price: sale.unitPrice,
        total_amount: sale.totalAmount,
        served_by: sale.servedBy,
        notes: sale.notes,
        created_at: sale.createdAt
      }));

      res.json({
        success: true,
        data: {
          sales: formattedSales,
          summary: {
            total_sales: parseInt(todaySummary?.total_sales) || 0,
            total_revenue: parseFloat(todaySummary?.total_revenue) || 0,
            total_quantity: parseInt(todaySummary?.total_quantity) || 0
          }
        }
      });

    } catch (error) {
      console.error('❌ Error fetching today service sales:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch today service sales'
      });
    }
  }
}