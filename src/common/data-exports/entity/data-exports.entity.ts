import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { StaffEntity } from '@/auth/staffs/entity';
import {
  DateColumn,
  EnumColumn,
  StringColumn,
  TextColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { DataTransferStatusEnum, DataTransferTypeEnum } from '@/shared/types';

// Tracks each export a staff member downloads; the file itself is never
// stored.
@Entity({ schema: 'common', name: 'data_exports' })
@Index('IDX_COMMON_DATA_EXPORTS_DELETED_AT', ['deletedAt'])
export class DataExportEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'data_export_id' })
  dataExportId: string;

  @EnumColumn({ name: 'type', enum: DataTransferTypeEnum })
  type: DataTransferTypeEnum;

  @StringColumn({ name: 'file_name' })
  fileName: string;

  // The filters the export was made with.
  @Column({ name: 'filters', type: 'jsonb', nullable: true })
  filters: Record<string, unknown> | null;

  @EnumColumn({
    name: 'status',
    enum: DataTransferStatusEnum,
    default: DataTransferStatusEnum.PENDING,
  })
  status: DataTransferStatusEnum;

  @Column({ name: 'total_rows', type: 'integer', default: 0 })
  totalRows: number;

  @TextColumn({ name: 'failure_reason', nullable: true })
  failureReason: string | null;

  @UuidColumn({ name: 'exported_by' })
  exportedBy: string;

  @DateColumn({ name: 'started_at', nullable: true })
  startedAt: Date | null;

  @DateColumn({ name: 'finished_at', nullable: true })
  finishedAt: Date | null;

  // Relations

  @ManyToOne(() => StaffEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'exported_by' })
  exporter: StaffEntity;
}
