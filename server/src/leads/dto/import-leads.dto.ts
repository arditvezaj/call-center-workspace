import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsObject } from 'class-validator';

export const MAX_IMPORT_ROWS = 1000;

export class ImportLeadsDto {
  /**
   * Rows are validated one by one in the service, as CreateLeadDto, so that
   * an invalid row is reported instead of rejecting the whole file.
   */
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_IMPORT_ROWS)
  @IsObject({ each: true })
  leads!: Record<string, unknown>[];
}
