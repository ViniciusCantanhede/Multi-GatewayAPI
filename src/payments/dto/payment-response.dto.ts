import { ApiProperty } from '@nestjs/swagger';
import { PaymentStatus } from '../interfaces';

export class PaymentResponseDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  id: string;

  @ApiProperty({ example: 99.99 })
  amount: number;

  @ApiProperty({ example: 'USD' })
  currency: string;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.COMPLETED })
  status: PaymentStatus;

  @ApiProperty({ example: 'mock', nullable: true })
  gatewayUsed: string | null;

  @ApiProperty({ example: '2026-03-12T19:00:00.000Z' })
  createdAt: Date;

  constructor(partial: Partial<PaymentResponseDto>) {
    Object.assign(this, partial);
  }
}
