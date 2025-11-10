import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Pharmacy } from './Pharmacy';

@Entity('customers')
export class Customer {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column()
  name: string;

  @Column()
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  address: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.customers)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;
}