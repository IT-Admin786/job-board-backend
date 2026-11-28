import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { StringColumn, UuidColumn } from '@/shared/decorators';

// Rows are removed outright on delete, so there is no deleted_at and this
// does not extend BaseJobScreeningIdealAnswerEntity (which brings it in).
@Entity({ schema: 'job', name: 'job_profile_screening_question_ideal_answers' })
@Index(
  'UQ_JOB_PROFILE_SCREENING_QUESTION_IDEAL_ANSWERS',
  ['jobProfileScreeningQuestionId', 'idealAnswer'],
  { unique: true },
)
export class JobProfileScreeningQuestionIdealAnswerEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_profile_screening_question_ideal_answer_id',
  })
  jobProfileScreeningQuestionIdealAnswerId: string;

  @UuidColumn({ name: 'job_profile_screening_question_id' })
  jobProfileScreeningQuestionId: string;

  @StringColumn({ name: 'ideal_answer' })
  idealAnswer: string;

  @CreateDateColumn({ name: 'created_at', select: false })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', nullable: true, select: false })
  updatedAt: Date | null;

  // Relations

  @ManyToOne(
    () => JobProfileScreeningQuestionEntity,
    (profileQuestion) => profileQuestion.idealAnswers,
    { nullable: false, onDelete: 'RESTRICT' },
  )
  @JoinColumn({ name: 'job_profile_screening_question_id' })
  jobProfileScreeningQuestion: JobProfileScreeningQuestionEntity;
}
