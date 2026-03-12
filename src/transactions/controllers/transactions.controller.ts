import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  ParseUUIDPipe,
  Logger,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TransactionService } from '../services/transaction.service';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { Transaction } from '../entities/transaction.entity';

@ApiTags('Transactions')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  private readonly logger = new Logger(TransactionsController.name);

  constructor(private readonly transactionService: TransactionService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiOperation({ summary: 'Criar nova transação com múltiplos produtos' })
  @ApiResponse({
    status: 201,
    description: 'Transação criada e processada com sucesso',
    type: Transaction,
  })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Produto ou cliente não encontrado' })
  @ApiResponse({ status: 429, description: 'Muitas requisições' })
  @ApiResponse({ status: 500, description: 'Falha no processamento de pagamento' })
  async create(@Body() dto: CreateTransactionDto): Promise<Transaction> {
    this.logger.log(
      `POST /transactions — client=${dto.clientEmail} product=${dto.productId} qty=${dto.quantity}`,
    );
    return this.transactionService.createTransaction(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar transação por ID' })
  @ApiParam({ name: 'id', description: 'UUID da transação' })
  @ApiResponse({
    status: 200,
    description: 'Transação encontrada',
    type: Transaction,
  })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Transação não encontrada' })
  async findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<Transaction> {
    this.logger.log(`GET /transactions/${id}`);
    return this.transactionService.getTransaction(id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todas as transações' })
  @ApiResponse({
    status: 200,
    description: 'Lista de transações',
    type: [Transaction],
  })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async findAll(): Promise<Transaction[]> {
    this.logger.log('GET /transactions');
    return this.transactionService.listTransactions();
  }
}
