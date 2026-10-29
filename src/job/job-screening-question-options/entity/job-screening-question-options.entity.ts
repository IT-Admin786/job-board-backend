import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseOptionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_options' })
@Index('IDX_JOB_SCREENING_QUESTION_OPTIONS_DELETED_AT', ['deletedAt'])
@Index(
  'UQ_JOB_SCREENING_QUESTION_OPTIONS',
  ['jobScreeningQuestionId', 'value'],
  {
    where: 'deleted_at IS NULL',
  },
)
export class JobScreeningQuestionOptionEntity extends BaseOptionEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_question_option_id' })
  jobScreeningQuestionOptionId: string;

  @UuidColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  // Relations

  @ManyToOne(() => JobScreeningQuestionEntity, (question) => question.options, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestion: JobScreeningQuestionEntity;
}
