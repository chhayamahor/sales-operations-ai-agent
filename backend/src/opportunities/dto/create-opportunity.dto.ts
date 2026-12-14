import { Type } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { STAGES } from '../../guidance/guidance.engine';

export class CreateOpportunityDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  customerName: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  needs?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  timing?: string;

  @IsIn(STAGES)
  stage: (typeof STAGES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  nextStep?: string;

  @IsOptional()
  @IsISO8601()
  followUpDate?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;
}
