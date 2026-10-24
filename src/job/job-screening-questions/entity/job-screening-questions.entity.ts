import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
import { JobScreeningQuestionCustomOptionEntity } from '@/job/job-screening-question-custom-options/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobEntity } from '@/job/jobs/entity';
import { BooleanColumn, StringColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_questions' })
@Index('IDX_JOB_SCREENING_QUESTIONS_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  @UuidColumn({ name: 'job_id' })
  jobId: string;

  @UuidColumn({ name: 'job_screening_question_type_id', nullable: true })
  jobScreeningQuestionTypeId: string | null;

  @StringColumn({ name: 'custom_question', nullable: true })
  customQuestion: string | null;

  @StringColumn({ name: 'custom_question_input_type', nullable: true })
  customQuestionInputType: string | null;

  @BooleanColumn({ name: 'deal_breaker', default: false })
  dealBreaker: boolean;

  @BooleanColumn({ name: 'is_required', default: false })
  isRequired: boolean;

  // Relations

  @ManyToOne(() => JobEntity, (job) => job.screeningQuestions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_id' })
  job: JobEntity;

  @ManyToOne(() => JobScreeningQuestionTypeEntity, (type) => type.questions, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'job_screening_question_type_id' })
  jobScreeningQuestionType: JobScreeningQuestionTypeEntity | null;

  @OneToMany(
    () => JobScreeningQuestionCustomOptionEntity,
    (customOption) => customOption.jobScreeningQuestion,
  )
  customOptions: JobScreeningQuestionCustomOptionEntity[];

  @OneToMany(
    () => JobScreeningIdealAnswerEntity,
    (idealAnswer) => idealAnswer.jobScreeningQuestion,
  )
  idealAnswers: JobScreeningIdealAnswerEntity[];
}
