import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity/job-profile-screening-question-ideal-answers.entity';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { ScreeningQuestionsEntity } from '@/job/screening-questions/entity';
import { BooleanColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_profile_screening_questions' })
@Index('IDX_JOB_PROFILE_SCREENING_QUESTIONS_DEACTIVATED_AT', ['deactivatedAt'])
@Index('IDX_JOB_PROFILE_SCREENING_QUESTIONS_DELETED_AT', ['deletedAt'])
@Index(
  'UQ_JOB_PROFILE_SCREENING_QUESTIONS',
  ['jobProfileId', 'screeningQuestionId'],
  { unique: true, where: `"deleted_at" IS NULL` },
)
export class JobProfileScreeningQuestionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_profile_screening_question_id' })
  jobProfileScreeningQuestionId: string;

  @UuidColumn({ name: 'screening_question_id' })
  screeningQuestionId: string;

  @UuidColumn({ name: 'job_profile_id' })
  jobProfileId: string;

  @BooleanColumn({ name: 'deal_breaker', default: false })
  dealBreaker: boolean;

  @BooleanColumn({ name: 'is_required', default: false })
  isRequired: boolean;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @ManyToOne(() => JobProfileEntity, (profile) => profile.screeningQuestions, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_profile_id' })
  profile: JobProfileEntity;

  @OneToMany(
    () => JobProfileScreeningQuestionIdealAnswerEntity,
    (idealAnswer) => idealAnswer.jobProfileScreeningQuestion,
    {
      nullable: false,
    },
  )
  idealAnswers: JobProfileScreeningQuestionIdealAnswerEntity[];

  @ManyToOne(
    () => ScreeningQuestionsEntity,
    (question) => question.jobProfileScreeningQuestions,
    {
      nullable: false,
      onDelete: 'RESTRICT',
    },
  )
  @JoinColumn({ name: 'screening_question_id' })
  screeningQuestion: ScreeningQuestionsEntity;
}
