import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Sale } from './Sale';
import { Product } from './Product';
import { Pharmacy } from './Pharmacy';

@Entity('sale_items')
export class SaleItem {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'pharmacy_id' })
  pharmacyId: string;

  @Column({ name: 'sale_id' })
  saleId: string;

  @Column({ name: 'product_id' })
  productId: string;

  @Column()
  quantity: number;

  @Column({ name: 'unit_sell_price', type: 'real' })
  unitSellPrice: number;

  @Column({ name: 'unit_buy_price', type: 'real' })
  unitBuyPrice: number;

  @Column({ name: 'total_sell_price', type: 'real' })
  totalSellPrice: number;

  @Column({ name: 'item_profit', type: 'real' })
  itemProfit: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => Pharmacy, pharmacy => pharmacy.sales)
  @JoinColumn({ name: 'pharmacy_id' })
  pharmacy: Pharmacy;

  @ManyToOne(() => Sale, sale => sale.saleItems)
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;

  @ManyToOne(() => Product, product => product.saleItems)
  @JoinColumn({ name: 'product_id' })
  product: Product;
}