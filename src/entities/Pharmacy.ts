import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Product } from './Product';
import { Sale } from './Sale';
import { Customer } from './Customer';
import { Service } from './Service';
import { ServiceSale } from './ServiceSale';
import { SyncLog } from './SyncLog';

@Entity('pharmacies')
export class Pharmacy {
  @PrimaryColumn()
  id: string;

  @Column()
  name: string;

  @Column()
  location: string;

  @Column({ nullable: true })
  address: string;

  @Column({ name: 'phone_number', nullable: true })
  phoneNumber: string;

  @Column({ nullable: true })
  email: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => Product, product => product.pharmacy)
  products: Product[];

  @OneToMany(() => Sale, sale => sale.pharmacy)
  sales: Sale[];

  @OneToMany(() => Customer, customer => customer.pharmacy)
  customers: Customer[];

  @OneToMany(() => Service, service => service.pharmacy)
  services: Service[];

  @OneToMany(() => ServiceSale, serviceSale => serviceSale.pharmacy)
  serviceSales: ServiceSale[];

  @OneToMany(() => SyncLog, syncLog => syncLog.pharmacy)
  syncLogs: SyncLog[];
}