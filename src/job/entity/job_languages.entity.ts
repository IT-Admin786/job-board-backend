import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { BaseEntity } from '@/shared/entity';
import { NameColumn } from '@/shared/decorators';

@Entity({ schema: 'job', name: 'job_languages' })
@Index('IDX_JOB_LANGUAGES_DELETED_AT', ['deletedAt'])
export class JobLanguageEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_language_id' })
  jobLanguageId: string;

  @Column({ name: 'job_id', type: 'uuid' })
  jobId: string;

  @NameColumn({ name: 'name', length: 255 })
  name: string;
}
