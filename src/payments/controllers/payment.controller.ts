import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  ParseUUIDPipe,
  Logger,
  UseGuards,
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
import { PaymentService } from '../services';
import { CreatePaymentDto, PaymentResponseDto } from '../dto';

@ApiTags('Payments')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @ApiOperation({ summary: 'Criar e processar um novo pagamento' })
  @ApiResponse({ status: 201, description: 'Pagamento processado', type: PaymentResponseDto })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos' })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 429, description: 'Muitas requisições' })
  @ApiResponse({ status: 500, description: 'Falha no processamento' })
  async create(@Body() dto: CreatePaymentDto): Promise<PaymentResponseDto> {
    this.logger.log(`POST /payments — amount=${dto.amount} currency=${dto.currency}`);
    return this.paymentService.createPayment(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar pagamento por ID' })
  @ApiParam({ name: 'id', description: 'UUID do pagamento' })
  @ApiResponse({ status: 200, description: 'Pagamento encontrado', type: PaymentResponseDto })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  @ApiResponse({ status: 404, description: 'Pagamento não encontrado' })
  async findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<PaymentResponseDto> {
    this.logger.log(`GET /payments/${id}`);
    return this.paymentService.getPaymentById(id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os pagamentos' })
  @ApiResponse({ status: 200, description: 'Lista de pagamentos', type: [PaymentResponseDto] })
  @ApiResponse({ status: 401, description: 'Não autorizado' })
  async findAll(): Promise<PaymentResponseDto[]> {
    this.logger.log('GET /payments');
    return this.paymentService.listPayments();
  }
}
