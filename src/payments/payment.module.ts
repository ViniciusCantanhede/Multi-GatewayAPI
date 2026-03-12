import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { PaymentController } from './controllers';
import { PaymentService, GatewayRouter, PAYMENT_GATEWAYS } from './services';
import { StripeGateway, MockGateway } from './gateways';

@Module({
  imports: [TypeOrmModule.forFeature([Payment])],
  controllers: [PaymentController],
  providers: [
    PaymentService,
    GatewayRouter,
    StripeGateway,
    MockGateway,
    {
      provide: PAYMENT_GATEWAYS,
      useFactory: (stripe: StripeGateway, mock: MockGateway) => [stripe, mock],
      inject: [StripeGateway, MockGateway],
    },
  ],
  exports: [PaymentService],
})
export class PaymentModule {}
