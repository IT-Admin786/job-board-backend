import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseJobScreeningIdealAnswerEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_template_ideal_answers' })
@Index('IDX_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS_DELETED_AT', ['deletedAt'])
@Index(
  'UQ_JOB_SCREENING_TEMPLATE_IDEAL_ANSWERS',
  ['jobScreeningQuestionTemplateId', 'idealAnswer'],
  {
    unique: true,
    where: 'deleted_at IS NULL',
  },
)
export class JobScreeningTemplateIdealAnswerEntity extends BaseJobScreeningIdealAnswerEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_template_ideal_answer_id',
  })
  jobScreeningTemplateIdealAnswerId: string;

  @UuidColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplateId: string;

  // Relations

  @ManyToOne(
    () => JobScreeningQuestionTemplateEntity,
    (template) => template.idealAnswers,
    { nullable: false, onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplate: JobScreeningQuestionTemplateEntity;
}
