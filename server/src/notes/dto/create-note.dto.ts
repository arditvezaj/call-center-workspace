import { CallOutcome } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateNoteDto {
  /** Required unless a call outcome is given. */
  @IsOptional()
  @IsString()
  content?: string;

  /** Set when the note logs a call. */
  @IsOptional()
  @IsEnum(CallOutcome)
  outcome?: CallOutcome;

  @IsString()
  @IsNotEmpty()
  leadId!: string;
}
