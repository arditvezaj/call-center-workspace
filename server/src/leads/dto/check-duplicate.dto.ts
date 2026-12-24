import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CheckDuplicateDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  company?: string | null;

  @IsOptional()
  @IsString()
  email?: string | null;

  @IsOptional()
  @IsString()
  phone?: string | null;

  /** The lead being edited, so that it does not match itself. */
  @IsOptional()
  @IsString()
  excludeId?: string;
}
