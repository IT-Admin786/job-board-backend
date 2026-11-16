import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import { JobScreeningIdealAnswerEntity } from '@/job/job-screening-ideal-answers/entity';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobEntity } from '@/job/jobs/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseJobScreeningQuestionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_questions' })
@Index('IDX_JOB_SCREENING_QUESTIONS_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionEntity extends BaseJobScreeningQuestionEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_screening_question_id' })
  jobScreeningQuestionId: string;

  @UuidColumn({ name: 'job_id' })
  jobId: string;

  @UuidColumn({ name: 'job_screening_question_type_id', nullable: true })
  jobScreeningQuestionTypeId: string | null;

  // Accepted answer range of a numeric question. null means no limit.
  @Column({ name: 'min_value', type: 'double precision', nullable: true })
  minValue: number | null;

  @Column({ name: 'max_value', type: 'double precision', nullable: true })
  maxValue: number | null;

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
    () => JobScreeningQuestionOptionEntity,
    (option) => option.jobScreeningQuestion,
    {
      cascade: true,
      orphanedRowAction: 'delete',
    },
  )
  options: JobScreeningQuestionOptionEntity[];

  @OneToMany(
    () => JobScreeningIdealAnswerEntity,
    (idealAnswer) => idealAnswer.jobScreeningQuestion,
    {
      cascade: true,
      orphanedRowAction: 'delete',
    },
  )
  idealAnswers: JobScreeningIdealAnswerEntity[];

  @OneToMany(
    () => JobApplicationQuestionAnswerEntity,
    (answer) => answer.jobScreeningQuestion,
  )
  applicationAnswers: JobApplicationQuestionAnswerEntity[];
}
