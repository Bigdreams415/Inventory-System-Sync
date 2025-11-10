import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Pharmacy } from './Pharmacy';
import { SaleItem } from './SaleItem';

@Entity('products')
export class Product {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column()
  name: string;

  @Column({ name: 'buy_price', type: 'real' })
  buyPrice: number;

  @Column({ name: 'sell_price', type: 'real' })
  sellPrice: number;

  @Column({ default: 0 })
  stock: number;

  @Column()
  category: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  barcode: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.products)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;

  @OneToMany(() => SaleItem, saleItem => saleItem.product)
  saleItems: SaleItem[];
}