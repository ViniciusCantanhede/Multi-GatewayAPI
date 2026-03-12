import { PaymentStatus } from './payment-status.enum';

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  status: PaymentStatus;
  message?: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  paymentMethod: string;
  description?: string;
}

export interface PaymentGateway {
  readonly name: string;

  processPayment(request: PaymentRequest): Promise<PaymentResult>;

  isAvailable(): Promise<boolean>;
}
