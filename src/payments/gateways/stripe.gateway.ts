import { Injectable, Logger } from '@nestjs/common';
import {
  PaymentGateway,
  PaymentRequest,
  PaymentResult,
  PaymentStatus,
} from '../interfaces';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StripeGateway implements PaymentGateway {
  readonly name = 'stripe';
  private readonly logger = new Logger(StripeGateway.name);

  async processPayment(request: PaymentRequest): Promise<PaymentResult> {
    this.logger.log(
      `Processing payment of ${request.amount} ${request.currency} via Stripe`,
    );

    // Simulate Stripe API call
    // In production, integrate with the real Stripe SDK here:
    //   const stripe = new Stripe(apiKey);
    //   const paymentIntent = await stripe.paymentIntents.create({ ... });
    await this.simulateApiLatency();

    const transactionId = `stripe_${uuidv4()}`;

    this.logger.log(`Stripe payment successful: ${transactionId}`);

    return {
      success: true,
      transactionId,
      status: PaymentStatus.COMPLETED,
      message: 'Payment processed successfully via Stripe',
    };
  }

  async isAvailable(): Promise<boolean> {
    // In production, perform a health-check against Stripe's API
    return true;
  }

  private simulateApiLatency(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 100));
  }
}
