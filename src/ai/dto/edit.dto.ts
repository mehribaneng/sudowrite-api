import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class EditDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50000)
  content: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  instruction: string;

  @IsString()
  @IsNotEmpty()
  documentId: string;
}
