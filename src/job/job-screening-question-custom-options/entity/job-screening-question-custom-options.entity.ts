import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_custom_options' })
@Index('IDX_JOB_SCREENING_QUESTION_CUSTOM_OPTIONS_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionCustomOptionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_custom_option_id',
  })
  jobScreeningQuestionCustomOptionId: string;

  @UuidColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  @UuidColumn({ name: 'job_screening_question_option_id' })
  jobScreeningQuestionOptionId: string;

  // Relations

  @ManyToOne(
    () => JobScreeningQuestionEntity,
    (question) => question.customOptions,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestion: JobScreeningQuestionEntity;

  @ManyToOne(
    () => JobScreeningQuestionOptionEntity,
    (option) => option.customOptions,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_screening_question_option_id' })
  jobScreeningQuestionOption: JobScreeningQuestionOptionEntity;
}
