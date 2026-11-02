import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionEntity } from '@/job/job-screening-questions/entity';
import { StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_ideal_answers' })
@Index('IDX_JOB_SCREENING_IDEAL_ANSWERS_DELETED_AT', ['deletedAt'])
@Index('UQ_IDEAL_ANSWER_UNIQUE', ['jobScreeningQuestionId', 'idealAnswer'], {
  where: 'deleted_at is null',
})
export class JobScreeningIdealAnswerEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_ideal_answer_id' })
  jobScreeningIdealAnswerId: string;

  @UuidColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  // null when the question is numeric and the answer is a min/max range.
  @StringColumn({ name: 'ideal_answer', nullable: true })
  idealAnswer: string | null;

  @Column({ name: 'min_value', type: 'double precision', nullable: true })
  minValue: number | null;

  @Column({ name: 'max_value', type: 'double precision', nullable: true })
  maxValue: number | null;

  // Relations

  @ManyToOne(
    () => JobScreeningQuestionEntity,
    (question) => question.idealAnswers,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_screening_question_id' })
  jobScreeningQuestion: JobScreeningQuestionEntity;
}
