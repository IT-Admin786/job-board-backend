import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { JobTypeEntity } from './job-types.entity';

@Entity({ schema: 'job', name: 'types' })
@Index('IDX_JOB_TYPES_DELETED_AT', ['deletedAt'])
export class TypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'type_id' })
  typeId: string;

  @NameColumn({ name: 'name', length: 255, unique: true })
  name: string;

  // Relations

  @OneToMany(() => JobTypeEntity, (jobType) => jobType.type, {
    nullable: true,
  })
  jobTypes: JobTypeEntity[] | null;
}
