import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { GatewaysModule } from './gateways/gateways.module';
import { ClientsModule } from './clients/clients.module';
import { ProductsModule } from './products/products.module';
import { TransactionsModule } from './transactions/transactions.module';
import databaseConfig from './config/database.config';
import appConfig from './config/app.config';

// Import entities
import { User } from './users/entities/user.entity';
import { Gateway } from './gateways/entities/gateway.entity';
import { Client } from './clients/entities/client.entity';
import { Product } from './products/entities/product.entity';
import { Transaction } from './transactions/entities/transaction.entity';
import { TransactionProduct } from './transactions/entities/transaction-product.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, appConfig],
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,  // janela de 60 segundos
        limit: 30,  // máximo 30 requisições por IP por janela
      },
    ]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbConfig = config.get('database');
        return {
          type: 'mysql' as const,
          host: dbConfig.host,
          port: dbConfig.port,
          username: dbConfig.username,
          password: dbConfig.password,
          database: dbConfig.database,
          entities: [User, Gateway, Client, Product, Transaction, TransactionProduct],
          synchronize: config.get<string>('app.nodeEnv') !== 'production',
          logging: config.get<string>('app.nodeEnv') === 'development',
        };
      },
    }),
    AuthModule,
    UsersModule,
    GatewaysModule,
    ClientsModule,
    ProductsModule,
    TransactionsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
