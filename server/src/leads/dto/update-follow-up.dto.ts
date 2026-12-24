import { IsISO8601, ValidateIf } from 'class-validator';

export class UpdateFollowUpDto {
  /** ISO 8601 date-time, or null to clear the reminder. */
  @ValidateIf((_, value) => value !== null)
  @IsISO8601({ strict: true })
  followUpAt!: string | null;
}
