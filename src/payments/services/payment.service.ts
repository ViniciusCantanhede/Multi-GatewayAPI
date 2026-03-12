import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../entities/payment.entity';
import { CreatePaymentDto, PaymentResponseDto } from '../dto';
import { PaymentStatus } from '../interfaces';
import { GatewayRouter } from './gateway-router.service';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly gatewayRouter: GatewayRouter,
  ) {}

  async createPayment(dto: CreatePaymentDto): Promise<PaymentResponseDto> {
    const payment = this.paymentRepository.create({
      amount: dto.amount,
      currency: dto.currency.toUpperCase(),
      paymentMethod: dto.paymentMethod,
      description: dto.description ?? null,
      status: PaymentStatus.PENDING,
    });

    const saved = await this.paymentRepository.save(payment);
    this.logger.log(`Payment created: ${saved.id}`);

    try {
      saved.status = PaymentStatus.PROCESSING;
      await this.paymentRepository.save(saved);

      const gateway = await this.gatewayRouter.selectGateway();
      const result = await gateway.processPayment({
        amount: dto.amount,
        currency: dto.currency,
        paymentMethod: dto.paymentMethod,
        description: dto.description,
      });

      saved.status = result.status;
      saved.gatewayUsed = gateway.name;
      saved.transactionId = result.transactionId;
      await this.paymentRepository.save(saved);

      this.logger.log(
        `Payment ${saved.id} processed via ${gateway.name}: ${result.status}`,
      );
    } catch (error: unknown) {
      saved.status = PaymentStatus.FAILED;
      await this.paymentRepository.save(saved);

      const message =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Payment ${saved.id} failed: ${message}`);
      throw new InternalServerErrorException('Payment processing failed');
    }

    return this.toResponseDto(saved);
  }

  async getPaymentById(id: string): Promise<PaymentResponseDto> {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException(`Payment with id "${id}" not found`);
    }
    return this.toResponseDto(payment);
  }

  async listPayments(): Promise<PaymentResponseDto[]> {
    const payments = await this.paymentRepository.find({
      order: { createdAt: 'DESC' },
    });
    return payments.map((p) => this.toResponseDto(p));
  }

  private toResponseDto(payment: Payment): PaymentResponseDto {
    return new PaymentResponseDto({
      id: payment.id,
      amount: Number(payment.amount),
      currency: payment.currency,
      status: payment.status,
      gatewayUsed: payment.gatewayUsed,
      createdAt: payment.createdAt,
    });
  }
}
