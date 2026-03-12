import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gateway } from './entities/gateway.entity';
import { GatewayIntegrationService } from './services/gateway-integration.service';

@Module({
  imports: [TypeOrmModule.forFeature([Gateway])],
  providers: [GatewayIntegrationService],
  exports: [GatewayIntegrationService],
})
export class GatewaysModule {}
