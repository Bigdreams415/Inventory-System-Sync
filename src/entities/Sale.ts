import { Entity, PrimaryColumn, Column, CreateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { SaleItem } from './SaleItem';
import { Pharmacy } from './Pharmacy';

@Entity('sales')
export class Sale {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column({ name: 'total_amount', type: 'real' })
  totalAmount: number;

  @Column({ name: 'total_profit', type: 'real' })
  totalProfit: number;

  @Column({ name: 'payment_method' })
  paymentMethod: 'cash' | 'card' | 'transfer';

  @Column({ default: 'completed' })
  status: 'completed' | 'refunded';

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.sales)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;

  @OneToMany(() => SaleItem, saleItem => saleItem.sale, { cascade: true })
  saleItems: SaleItem[];
}