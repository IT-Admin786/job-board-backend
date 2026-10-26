import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { NameColumn, StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_types' })
@Index('IDX_JOB_SCREENING_QUESTION_TYPES_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_JOB_SCREENING_QUESTION_TYPES_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionTypeEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_question_type_id' })
  jobScreeningQuestionTypeId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @StringColumn({ name: 'question_template' })
  questionTemplate: string;

  @StringColumn({ name: 'input_type' })
  inputType: string;

  @Column({
    name: 'deactivated_at',
    type: 'timestamp',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(
    () => JobScreeningQuestionTypeOptionEntity,
    (typeOption) => typeOption.jobScreeningQuestionType,
  )
  typeOptions: JobScreeningQuestionTypeOptionEntity[];

  @OneToMany(
    () => JobScreeningQuestionEntity,
    (question) => question.jobScreeningQuestionType,
  )
  questions: JobScreeningQuestionEntity[];
}
