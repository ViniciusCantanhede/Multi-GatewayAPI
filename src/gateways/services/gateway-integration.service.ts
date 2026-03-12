import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios, { AxiosInstance } from 'axios';
import { Gateway } from '../entities/gateway.entity';

export interface GatewayPaymentRequest {
  amount: number;
  name: string;
  email: string;
  cardNumber: string;
  cvv: string;
}

export interface GatewayPaymentResponse {
  success: boolean;
  transactionId: string;
  message?: string;
}

@Injectable()
export class GatewayIntegrationService {
  private readonly logger = new Logger(GatewayIntegrationService.name);
  private gateway1Client: AxiosInstance;
  private gateway2Client: AxiosInstance;
  private gateway1Token: string | null = null;
  private readonly gateway1Email: string;
  private readonly gateway1LoginToken: string;
  private readonly gateway2AuthToken: string;
  private readonly gateway2AuthSecret: string;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Gateway)
    private readonly gatewayRepository: Repository<Gateway>,
  ) {
    const gateway1Url = this.configService.getOrThrow<string>('GATEWAY_1_URL') || 'http://localhost:3001';
    const gateway2Url = this.configService.getOrThrow<string>('GATEWAY_2_URL') || 'http://localhost:3002';
    this.gateway1Email = this.configService.get<string>('GATEWAY_1_EMAIL', 'dev@betalent.tech');
    this.gateway1LoginToken = this.configService.getOrThrow<string>('GATEWAY_1_TOKEN');
    this.gateway2AuthToken = this.configService.getOrThrow<string>('GATEWAY_2_AUTH_TOKEN');
    this.gateway2AuthSecret = this.configService.getOrThrow<string>('GATEWAY_2_AUTH_SECRET');

    this.gateway1Client = axios.create({
      baseURL: gateway1Url,
      timeout: 10000,
    });

    this.gateway2Client = axios.create({
      baseURL: gateway2Url,
      timeout: 10000,
    });

    // Autenticar no Gateway 1 ao iniciar
    this.authenticateGateway1();
  }

  private async authenticateGateway1(): Promise<void> {
    try {
      const response = await this.gateway1Client.post('/login', {
        email: this.gateway1Email,
        token: this.gateway1LoginToken,
      });
      this.gateway1Token = response.data.token;
      this.logger.log('Gateway 1 authenticated successfully');
    } catch (error) {
      this.logger.error('Failed to authenticate with Gateway 1');
      this.gateway1Token = null;
    }
  }

  async processPayment(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    // Buscar gateways ativos ordenados por prioridade
    const gateways = await this.gatewayRepository.find({
      where: { isActive: true },
      order: { priority: 'ASC' },
    });

    if (gateways.length === 0) {
      throw new InternalServerErrorException('No payment gateways available');
    }

    let lastError: Error | null = null;

    for (const gateway of gateways) {
      try {
        this.logger.log(`Attempting payment with gateway: ${gateway.name}`);
        const response = await this.tryPaymentWithGateway(gateway, request);
        this.logger.log(`Payment successful with gateway ${gateway.name}: ${response.transactionId}`);
        return response;
      } catch (error: unknown) {
        lastError = error as Error;
        this.logger.warn(`Payment failed with gateway ${gateway.name}: ${lastError?.message}`);
        // Continua para o próximo gateway
      }
    }

    // Se chegou aqui, todos os gateways falharam
    this.logger.error(`All payment gateways failed. Last error: ${lastError?.message}`);
    throw new InternalServerErrorException(
      `Payment processing failed with all gateways: ${lastError?.message}`,
    );
  }

  private async tryPaymentWithGateway(
    gateway: Gateway,
    request: GatewayPaymentRequest,
  ): Promise<GatewayPaymentResponse> {
    if (gateway.name.toLowerCase().includes('gateway-1') || gateway.name === 'gateway_1') {
      return this.processWithGateway1(request);
    } else if (gateway.name.toLowerCase().includes('gateway-2') || gateway.name === 'gateway_2') {
      return this.processWithGateway2(request);
    } else {
      throw new BadRequestException(`Unknown gateway: ${gateway.name}`);
    }
  }

  private async processWithGateway1(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    // Se não temos token, tenta se autenticar
    if (!this.gateway1Token) {
      await this.authenticateGateway1();
    }

    if (!this.gateway1Token) {
      throw new Error('Failed to authenticate with Gateway 1');
    }

    const response = await this.gateway1Client.post(
      '/transactions',
      {
        amount: request.amount,
        name: request.name,
        email: request.email,
        cardNumber: request.cardNumber,
        cvv: request.cvv,
      },
      {
        headers: {
          Authorization: `Bearer ${this.gateway1Token}`,
        },
      },
    );

    return {
      success: true,
      transactionId: response.data.id,
      message: response.data.message,
    };
  }

  private async processWithGateway2(request: GatewayPaymentRequest): Promise<GatewayPaymentResponse> {
    const response = await this.gateway2Client.post(
      '/transacoes',
      {
        valor: request.amount,
        nome: request.name,
        email: request.email,
        numeroCartao: request.cardNumber,
        cvv: request.cvv,
      },
      {
        headers: {
          'Gateway-Auth-Token': this.gateway2AuthToken,
          'Gateway-Auth-Secret': this.gateway2AuthSecret,
        },
      },
    );

    return {
      success: true,
      transactionId: response.data.id,
      message: response.data.message,
    };
  }

  async processRefund(gatewayName: string, transactionId: string): Promise<{ success: boolean }> {
    const gateway = await this.gatewayRepository.findOne({
      where: { name: gatewayName, isActive: true },
    });

    if (!gateway) {
      throw new BadRequestException(`Gateway not found or inactive: ${gatewayName}`);
    }

    try {
      if (gatewayName.toLowerCase().includes('gateway-1')) {
        await this.processRefundGateway1(transactionId);
      } else if (gatewayName.toLowerCase().includes('gateway-2')) {
        await this.processRefundGateway2(transactionId);
      }

      this.logger.log(`Refund processed successfully for transaction: ${transactionId}`);
      return { success: true };
    } catch (error: unknown) {
      this.logger.error(`Refund failed for transaction ${transactionId}: ${(error as Error)?.message}`);
      throw error;
    }
  }

  private async processRefundGateway1(transactionId: string): Promise<void> {
    if (!this.gateway1Token) {
      await this.authenticateGateway1();
    }

    await this.gateway1Client.post(
      `/transactions/${transactionId}/charge_back`,
      {},
      {
        headers: {
          Authorization: `Bearer ${this.gateway1Token}`,
        },
      },
    );
  }

  private async processRefundGateway2(transactionId: string): Promise<void> {
    await this.gateway2Client.post(
      '/transacoes/reembolso',
      { id: transactionId },
      {
        headers: {
          'Gateway-Auth-Token': this.gateway2AuthToken,
          'Gateway-Auth-Secret': this.gateway2AuthSecret,
        },
      },
    );
  }
}
