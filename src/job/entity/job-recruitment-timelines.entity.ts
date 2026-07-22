import { Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_recruitment_timelines' })
@Index('IDX_JOB_RECRUITMENT_TIMELINES_DELETED_AT', ['deletedAt'])
export class JobRecruitmentTimelineEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_recruitment_timeline_id' })
  jobRecruitmentTimeLineId: string;

  @NameColumn({ name: 'name', length: 255 })
  name: string;
}
