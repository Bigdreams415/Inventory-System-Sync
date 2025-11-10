import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Pharmacy } from './Pharmacy';
import { Service } from './Service';

@Entity('service_sales')
export class ServiceSale {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column({ name: 'service_id' })
  serviceId: string;

  @Column()
  quantity: number;

  @Column({ name: 'unit_price', type: 'real' })
  unitPrice: number;

  @Column({ name: 'total_amount', type: 'real' })
  totalAmount: number;

  @Column({ name: 'served_by' })
  servedBy: string;

  @Column({ nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.serviceSales)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;

  @ManyToOne(() => Service, service => service.serviceSales)
  @JoinColumn({ name: 'service_id' })
  service: Service;
}