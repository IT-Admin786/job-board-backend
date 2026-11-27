import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { ScreeningQuestionTypeOptionEntity } from '@/job/screening-question-type-options/entity';
import { JobScreeningQuestionInputType } from '@/job/screening-questions/types';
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
    () => ScreeningQuestionTypeOptionEntity,
    (typeOption) => typeOption.screeningQuestion,
  )
  typeOptions: ScreeningQuestionTypeOptionEntity[];

  @OneToMany(
    () => JobScreeningQuestionEntity,
    (question) => question.screeningQuestion,
  )
  questions: JobScreeningQuestionEntity[];
}
