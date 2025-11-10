import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Pharmacy } from './Pharmacy';

@Entity('sync_logs')
export class SyncLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column()
  action: 'push' | 'pull';

  @Column()
  entityType: 'sale' | 'service' | 'product' | 'customer' | 'service_sale';

  @Column({ name: 'records_count' })
  recordsCount: number;

  @Column({ default: 'success' })
  status: 'success' | 'failed';

  @Column({ type: 'text', nullable: true })
  error: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.syncLogs)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;
}