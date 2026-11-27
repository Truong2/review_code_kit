import { Check, Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('orders')
@Check('CHK_orders_status', `"status" IN ('pending', 'paid', 'cancelled')`)
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  total: string;
}
