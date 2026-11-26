import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { JobScreeningQuestionTypeOptionEntity } from '@/job/job-screening-question-type-options/entity';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import {
  DateColumn,
  EnumColumn,
  NameColumn,
  StringColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'screening_questions' })
@Index('IDX_SCREENING_QUESTIONS_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_SCREENING_QUESTIONS_DELETED_AT', ['deletedAt'])
export class ScreeningQuestionsEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'screening_question_id' })
  screeningQuestionId: string;

  @NameColumn({ name: 'label' })
  label: string;

  @StringColumn({ name: 'questions' })
  question: string;

  @EnumColumn({ name: 'input_type', enum: JobScreeningQuestionInputType })
  inputType: JobScreeningQuestionInputType;

  @DateColumn({
    name: 'deactivated_at',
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
