import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import type {
  DataImportIssue,
  DataImportSummary,
} from '@/common/data-imports/types';
import {
  DateColumn,
  EnumColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';

// Tracks each uploaded file; its rows are written straight into their own
// tables and never stored here.
@Entity({ schema: 'common', name: 'data_imports' })
@Index('IDX_COMMON_DATA_IMPORTS_DELETED_AT', ['deletedAt'])
// The same file can be uploaded again only after a failed attempt.
@Index('UQ_COMMON_DATA_IMPORTS_FILE_HASH', ['fileHash'], {
  unique: true,
  where: `"status" <> 'failed' AND "deleted_at" IS NULL`,
})
export class DataImportEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'data_import_id' })
  dataImportId: string;

  @EnumColumn({ name: 'type', enum: DataTransferTypeEnum })
  type: DataTransferTypeEnum;

  @StringColumn({ name: 'file_name' })
  fileName: string;

  // sha256 of the uploaded bytes, hex encoded.
  @StringColumn({ name: 'file_hash', length: 64 })
  fileHash: string;

  @Column({ name: 'file_size', type: 'integer' })
  fileSize: number;

  @EnumColumn({
    name: 'status',
    enum: DataTransferStatusEnum,
    default: DataTransferStatusEnum.PENDING,
  })
  status: DataTransferStatusEnum;

  @Column({ name: 'total_rows', type: 'integer', default: 0 })
  totalRows: number;

  @Column({ name: 'issue_count', type: 'integer', default: 0 })
  issueCount: number;

  @Column({ name: 'summary', type: 'jsonb', nullable: true })
  summary: DataImportSummary | null;

  // Problem rows only, capped in size. Not selected by default: only
  // fetched for a single import.
  @Column({ name: 'issues', type: 'jsonb', nullable: true, select: false })
  issues: DataImportIssue[] | null;

  // Rows in the result files below.
  @Column({ name: 'imported_rows', type: 'integer', default: 0 })
  importedRows: number;

  @Column({ name: 'error_rows', type: 'integer', default: 0 })
  errorRows: number;

  // The rows that were imported, as uploaded, with contact_key linked to
  // each record (see ContactImportResultExport). A public URL for now.
  @TextColumn({ name: 'imported_file_url', nullable: true })
  importedFileUrl: string | null;

  // The rows that were not imported, as uploaded, with an error_message
  // column; fixed, the file can be uploaded again. A public URL for now.
  @TextColumn({ name: 'error_file_url', nullable: true })
  errorFileUrl: string | null;

  @TextColumn({ name: 'failure_reason', nullable: true })
  failureReason: string | null;

  @UuidColumn({ name: 'imported_by' })
  importedBy: string;

  @DateColumn({ name: 'started_at', nullable: true })
  startedAt: Date | null;

  @DateColumn({ name: 'finished_at', nullable: true })
  finishedAt: Date | null;

  // Relations

  @ManyToOne(() => StaffEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'imported_by' })
  importer: StaffEntity;
}
