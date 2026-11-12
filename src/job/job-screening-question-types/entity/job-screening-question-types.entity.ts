import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { EnumColumn, NameColumn, StringColumn } from '@/shared/decorators';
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

  @EnumColumn({ name: 'input_type', enum: JobScreeningQuestionInputType })
  inputType: JobScreeningQuestionInputType;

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

  @OneToMany(
    () => JobScreeningQuestionTemplateEntity,
    (template) => template.jobScreeningQuestionType,
  )
  questionTemplates: JobScreeningQuestionTemplateEntity[];
}
