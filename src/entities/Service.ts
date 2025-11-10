import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Pharmacy } from './Pharmacy';
import { ServiceSale } from './ServiceSale';

@Entity('services')
export class Service {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column()
  name: string;

  @Column()
  category: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'real' })
  price: number;

  @Column()
  duration: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.services)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;

  @OneToMany(() => ServiceSale, serviceSale => serviceSale.service)
  serviceSales: ServiceSale[];
}