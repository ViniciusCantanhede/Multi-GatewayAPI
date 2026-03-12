import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  ForeignKey,
  JoinColumn,
} from 'typeorm';
import { TransactionStatus } from '../../common/enums/transaction-status.enum';
import { Client } from '../../clients/entities/client.entity';
import { Gateway } from '../../gateways/entities/gateway.entity';
import { TransactionProduct } from './transaction-product.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Client, (client) => client.transactions, { eager: true })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column()
  clientId: string;

  @ManyToOne(() => Gateway, { eager: true, nullable: true })
  @JoinColumn({ name: 'gatewayId' })
  gateway: Gateway | null;

  @Column({ nullable: true })
  gatewayId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  externalId: string | null;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column({ type: 'bigint' })
  amount: number; // em centavos

  @Column({ type: 'varchar', length: 4, nullable: true })
  cardLastNumbers: string | null;

  @OneToMany(() => TransactionProduct, (tp) => tp.transaction, { eager: true })
  transactionProducts: TransactionProduct[];

  @CreateDateColumn()
  createdAt: Date;
}
