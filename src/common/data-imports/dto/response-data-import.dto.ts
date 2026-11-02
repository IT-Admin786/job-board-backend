import { ApiPropertyOptional } from '@nestjs/swagger';

import { DATA_IMPORT_LIMITS } from '@/common/data-imports/constants';
import {
  DateField,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';

export class DataImportIssueResponseDto {
  @StringField({ example: 'Phones' })
  sheet: string;

  @NumberField({
    example: 14,
    description: 'Excel row number (1 is the heading row)',
  })
  row: number;

  @StringField({ example: 'mobile', optional: true })
  column?: string;

  @StringField({
    example: 'C00014',
    description: "the row's key column, e.g. contact_key",
    optional: true,
  })
  key?: string;

  @StringField({
    example:
      'mobile must be 6 to 20 digits without a country code, e.g. 4155550101',
  })
  message: string;
}

export class DataImportResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  dataImportId: string;

  @StringField({
    enum: DataTransferTypeEnum,
    example: DataTransferTypeEnum.CONTACTS,
  })
  type: DataTransferTypeEnum;

  @StringField({ example: 'contacts-october.xlsx' })
  fileName: string;

  @StringField({ example: '9f86d081884c7d659a2feaa0c55ad015...' })
  fileHash: string;

  @NumberField({ example: 1048576, description: 'bytes' })
  fileSize: number;

  @StringField({
    enum: DataTransferStatusEnum,
    example: DataTransferStatusEnum.COMPLETED,
  })
  status: DataTransferStatusEnum;

  @NumberField({ example: 3000, description: 'rows of the main sheet' })
  totalRows: number;

  @NumberField({ example: 52 })
  issueCount: number;

  @ApiPropertyOptional({
    description: 'counts per table',
    type: 'object',
    additionalProperties: {
      type: 'object',
      additionalProperties: { type: 'number' },
    },
    example: {
      contacts: { inFile: 3000, created: 2500, updated: 400, flagged: 40 },
      emails: { inFile: 4500, inserted: 4400, restored: 0, skipped: 100 },
    },
    nullable: true,
  })
  summary: Record<string, Record<string, number>> | null;

  @ApiPropertyOptional({
    description: `problem rows; only returned when fetching one import, and only the first ${DATA_IMPORT_LIMITS.maxStoredIssues}`,
    type: [DataImportIssueResponseDto],
    nullable: true,
  })
  issues?: DataImportIssueResponseDto[] | null;

  @StringField({
    example: 'The file has no Contacts sheet.',
    nullable: true,
  })
  failureReason: string | null;

  @UuidField({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  importedBy: string;

  @DateField({ example: '2026-10-29T10:00:00.000Z', nullable: true })
  startedAt: Date | null;

  @DateField({ example: '2026-10-29T10:00:42.000Z', nullable: true })
  finishedAt: Date | null;
}
