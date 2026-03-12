import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';
import { TransactionProduct } from '../entities/transaction-product.entity';
import { Product } from '../../products/entities/product.entity';
import { Client } from '../../clients/entities/client.entity';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { GatewayIntegrationService } from '../../gateways/services/gateway-integration.service';
import { TransactionStatus } from '../../common/enums/transaction-status.enum';

@Injectable()
export class TransactionService {
  private readonly logger = new Logger(TransactionService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionProduct)
    private readonly transactionProductRepository: Repository<TransactionProduct>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    private readonly gatewayService: GatewayIntegrationService,
  ) {}

  async createTransaction(dto: CreateTransactionDto): Promise<Transaction> {
    // 1. Buscar ou criar cliente
    let client = await this.clientRepository.findOne({
      where: { email: dto.clientEmail },
    });

    if (!client) {
      client = this.clientRepository.create({
        name: dto.clientName,
        email: dto.clientEmail,
      });
      client = await this.clientRepository.save(client);
      this.logger.log(`New client created: ${client.id}`);
    }

    // 2. Buscar produto
    const product = await this.productRepository.findOne({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException(`Product not found: ${dto.productId}`);
    }

    // 3. Calcular valor total
    const totalAmount = product.amount * dto.quantity;

    // 4. Criar transação no banco (status PENDING)
    const transaction = this.transactionRepository.create({
      client,
      amount: totalAmount,
      status: TransactionStatus.PENDING,
      cardLastNumbers: dto.cardNumber.slice(-4),
    });

    const savedTransaction = await this.transactionRepository.save(transaction);
    this.logger.log(`Transaction created with ID: ${savedTransaction.id}`);

    // 5. Criar registro de transaction_product
    const transactionProduct = this.transactionProductRepository.create({
      transaction: savedTransaction,
      product,
      quantity: dto.quantity,
    });

    await this.transactionProductRepository.save(transactionProduct);

    // 6. Tentar processar pagamento com o gateway
    try {
      const paymentResponse = await this.gatewayService.processPayment({
        amount: totalAmount,
        name: dto.clientName,
        email: dto.clientEmail,
        cardNumber: dto.cardNumber,
        cvv: dto.cvv,
      });

      // 7. Atualizar transação com status COMPLETED
      savedTransaction.status = TransactionStatus.COMPLETED;
      savedTransaction.externalId = paymentResponse.transactionId;
      // gateway info será setado em um próximo endpoint
      await this.transactionRepository.save(savedTransaction);

      this.logger.log(`Transaction processed successfully: ${savedTransaction.id}`);
      return savedTransaction;
    } catch (error: unknown) {
      // 7. Se payment falhar, marcar como FAILED
      savedTransaction.status = TransactionStatus.FAILED;
      await this.transactionRepository.save(savedTransaction);

      this.logger.error(`Payment processing failed for transaction ${savedTransaction.id}`);
      throw new InternalServerErrorException(
        `Payment processing failed: ${(error as Error)?.message}`,
      );
    }
  }

  async getTransaction(id: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id },
      relations: ['transactionProducts', 'transactionProducts.product', 'client', 'gateway'],
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction not found: ${id}`);
    }

    return transaction;
  }

  async listTransactions(): Promise<Transaction[]> {
    return this.transactionRepository.find({
      relations: ['client', 'gateway', 'transactionProducts', 'transactionProducts.product'],
      order: { createdAt: 'DESC' },
    });
  }

  async getClientTransactions(clientId: string): Promise<Transaction[]> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId },
    });

    if (!client) {
      throw new NotFoundException(`Client not found: ${clientId}`);
    }

    return this.transactionRepository.find({
      where: { client: { id: clientId } },
      relations: ['gateway', 'transactionProducts', 'transactionProducts.product'],
      order: { createdAt: 'DESC' },
    });
  }

  async refundTransaction(id: string): Promise<{ success: boolean }> {
    const transaction = await this.getTransaction(id);

    if (transaction.status !== TransactionStatus.COMPLETED) {
      throw new BadRequestException(
        `Cannot refund transaction with status ${transaction.status}`,
      );
    }

    if (!transaction.gateway || !transaction.externalId) {
      throw new BadRequestException(`Transaction needs gateway info to be refunded`);
    }

    try {
      await this.gatewayService.processRefund(transaction.gateway.name, transaction.externalId);

      transaction.status = TransactionStatus.REFUNDED;
      await this.transactionRepository.save(transaction);

      this.logger.log(`Transaction refunded successfully: ${id}`);
      return { success: true };
    } catch (error: unknown) {
      this.logger.error(`Refund failed for transaction ${id}`);
      throw new InternalServerErrorException(
        `Refund processing failed: ${(error as Error)?.message}`,
      );
    }
  }
}
