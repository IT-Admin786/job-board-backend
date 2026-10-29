import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseOptionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_type_options' })
@Index('IDX_JOB_SCREENING_QUESTION_TYPE_OPTIONS_DEACTIVATED_AT', [
  'deactivatedAt',
])
@Index('IDX_JOB_SCREENING_QUESTION_TYPE_OPTIONS_DELETED_AT', ['deletedAt'])
@Index(
  'UQ_JOB_SCREENING_QUESTION_TYPE_OPTIONS',
  ['jobScreeningQuestionTypeId', 'value'],
  {
    where: 'deleted_at IS NULL',
  },
)
export class JobScreeningQuestionTypeOptionEntity extends BaseOptionEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_type_option_id',
  })
  jobScreeningQuestionTypeOptionId: string;

  @UuidColumn({ name: 'job_screening_question_type_id' })
  jobScreeningQuestionTypeId: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => JobScreeningQuestionTypeEntity, (type) => type.typeOptions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_screening_question_type_id' })
  jobScreeningQuestionType: JobScreeningQuestionTypeEntity;
}
