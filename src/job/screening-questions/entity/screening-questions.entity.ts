import { Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { ScreeningQuestionOptionEntity } from '@/job/screening-question-options/entity';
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
@Index('UQ_SCREENING_QUESTIONS_QUESTION_HASH', ['questionHash'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class ScreeningQuestionsEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'screening_question_id' })
  screeningQuestionId: string;

  @NameColumn({ name: 'label' })
  label: string;

  @StringColumn({ name: 'questions' })
  question: string;

  // sha256 of the normalized question text, hex encoded. See hashScreeningQuestion.
  @StringColumn({ name: 'question_hash', length: 64 })
  questionHash: string;

  @EnumColumn({ name: 'input_type', enum: JobScreeningQuestionInputType })
  inputType: JobScreeningQuestionInputType;

  @DateColumn({
    name: 'deactivated_at',
    nullable: true,
  })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(
    () => ScreeningQuestionOptionEntity,
    (option) => option.screeningQuestion,
  )
  options: ScreeningQuestionOptionEntity[];

  @OneToMany(
    () => JobScreeningQuestionEntity,
    (question) => question.screeningQuestion,
  )
  questions: JobScreeningQuestionEntity[];

  @OneToMany(
    () => JobProfileScreeningQuestionEntity,
    (profileQuestion) => profileQuestion.screeningQuestion,
  )
  jobProfileScreeningQuestions: JobProfileScreeningQuestionEntity[];
}
