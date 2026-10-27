import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionCustomOptionEntity } from '@/job/job-screening-question-custom-options/entity';
import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import { StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_options' })
@Index('IDX_JOB_SCREENING_QUESTION_OPTIONS_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_JOB_SCREENING_QUESTION_OPTIONS_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionOptionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_question_option_id' })
  jobScreeningQuestionOptionId: string;

  @StringColumn({ name: 'value' })
  value: string;

  @StringColumn({ name: 'label' })
  label: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(
    () => JobScreeningQuestionTypeOptionEntity,
    (typeOption) => typeOption.jobScreeningQuestionOption,
  )
  typeOptions: JobScreeningQuestionTypeOptionEntity[];

  @OneToMany(
    () => JobScreeningQuestionCustomOptionEntity,
    (customOption) => customOption.jobScreeningQuestionOption,
  )
  customOptions: JobScreeningQuestionCustomOptionEntity[];
}
