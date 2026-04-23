import {
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { ReportFormat } from '../../generators/generator.interface';

const SUPPORTED_FORMATS: ReportFormat[] = ['xlsx', 'pdf'];

export class CreateRunDto {
  @IsString()
  @IsNotEmpty()
  reportId!: string;

  @IsIn(SUPPORTED_FORMATS)
  format!: ReportFormat;

  @IsOptional()
  @IsObject()
  parameters?: Record<string, unknown>;
}
