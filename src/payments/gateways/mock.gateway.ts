import { Injectable, Logger } from '@nestjs/common';
import {
  PaymentGateway,
  PaymentRequest,
  PaymentResult,
  PaymentStatus,
} from '../interfaces';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MockGateway implements PaymentGateway {
  readonly name = 'mock';
  private readonly logger = new Logger(MockGateway.name);

  async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    this.logger.log(
      `[Mock] Processing payment of ${request.amount} ${request.currency}`,
    );

    await this.simulateApiLatency();

    const transactionId = `mock_${uuidv4()}`;

    this.logger.log(`[Mock] Payment successful: ${transactionId}`);

    return {
      success: true,
      transactionId,
      status: PaymentStatus.COMPLETED,
      message: 'Payment processed successfully via MockGateway',
    };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  private simulateApiLatency(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 50));
  }
}
