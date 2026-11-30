import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { OrderDocKind } from '@prisma/client';

export class CreateOrderDocumentDto {
  @IsEnum(OrderDocKind) kind!: OrderDocKind;
  @IsString() @MaxLength(500) fileUrl!: string;
  @IsOptional() @IsString() @MaxLength(200) fileName?: string;
  // К чьей части заказа: покупателю нужно, когда продавцов несколько.
  @IsOptional() @IsUUID() sellerId?: string;
  @IsOptional() @IsString() @MaxLength(60) number?: string;
  @IsOptional() @IsDateString() docDate?: string;
  @IsOptional() @IsNumber() @Min(0) amount?: number;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
