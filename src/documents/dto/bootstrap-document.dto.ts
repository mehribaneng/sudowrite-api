import { IsOptional, IsString, MaxLength } from 'class-validator';

export class BootstrapDocumentDto {
  @IsString()
  @IsOptional()
  @MaxLength(50000)
  initialText?: string;
}
