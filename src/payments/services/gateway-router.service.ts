import { Injectable, Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentGateway } from '../interfaces';

export const PAYMENT_GATEWAYS = 'PAYMENT_GATEWAYS';

@Injectable()
export class GatewayRouter {
  private readonly logger = new Logger(GatewayRouter.name);

  constructor(
    @Inject(PAYMENT_GATEWAYS)
    private readonly gateways: PaymentGateway[],
    private readonly configService: ConfigService,
  ) {}

  async selectGateway(): Promise<PaymentGateway> {
    const defaultName = this.configService.get<string>('app.defaultGateway');

    // Try the configured default gateway first
    const preferred = this.gateways.find((g) => g.name === defaultName);
    if (preferred && (await preferred.isAvailable())) {
      this.logger.log(`Selected preferred gateway: ${preferred.name}`);
      return preferred;
    }

    // Fallback: iterate through all gateways and pick the first available one
    for (const gateway of this.gateways) {
      if (await gateway.isAvailable()) {
        this.logger.warn(
          `Preferred gateway "${defaultName}" unavailable — falling back to "${gateway.name}"`,
        );
        return gateway;
      }
    }

    throw new Error('No payment gateway is currently available');
  }
}
