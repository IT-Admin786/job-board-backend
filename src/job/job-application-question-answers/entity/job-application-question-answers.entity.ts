import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { BooleanColumn, StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_application_question_answers' })
@Index('IDX_JOB_APPLICATION_QUESTION_ANSWERS_DELETED_AT', ['deletedAt'])
// One live answer per question, or for a question that allows multiple
// answers (checkbox), one per question and value - see getAnswerKey().
@Index(
  'UQ_JOB_APPLICATION_QUESTION_ANSWERS',
  ['jobApplicationId', 'jobScreeningQuestionId'],
  {
    unique: true,
    where: '"deleted_at" IS NULL AND NOT "allows_multiple_answers"',
  },
)
@Index(
  'UQ_JOB_APPLICATION_QUESTION_ANSWERS_VALUE',
  ['jobApplicationId', 'jobScreeningQuestionId', 'answerValue'],
  {
    unique: true,
    where: '"deleted_at" IS NULL AND "allows_multiple_answers"',
  },
)
export class JobApplicationQuestionAnswerEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_application_question_answer_id',
  })
  jobApplicationQuestionAnswerId: string;

  @UuidColumn({ name: 'job_application_id' })
  jobApplicationId: string;

  @UuidColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  @StringColumn({ name: 'answer_label' })
  answerLabel: string;

  @StringColumn({ name: 'answer_value' })
  answerValue: string;

  @BooleanColumn({ name: 'is_ideal', default: false })
  isIdeal: boolean;

  // Whether the question took one answer per checked option when answered,
  // which decides the unique index that applies.
  @BooleanColumn({ name: 'allows_multiple_answers', default: false })
  allowsMultipleAnswers: boolean;

  // Relations

  @ManyToOne(
    () => JobApplicationEntity,
    (jobApplication) => jobApplication.questionAnswers,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_application_id' })
  jobApplication: JobApplicationEntity;

  @ManyToOne(
    () => JobScreeningQuestionEntity,
    (question) => question.applicationAnswers,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestion: JobScreeningQuestionEntity;
}
