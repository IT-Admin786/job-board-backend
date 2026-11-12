import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseOptionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_option_templates' })
@Index('IDX_JOB_SCREENING_QUESTION_OPTION_TEMPLATES_DELETED_AT', ['deletedAt'])
@Index(
  'UQ_JOB_SCREENING_QUESTION_OPTION_TEMPLATES',
  ['jobScreeningQuestionTemplateId', 'value'],
  {
    unique: true,
    where: 'deleted_at IS NULL',
  },
)
export class JobScreeningQuestionOptionTemplateEntity extends BaseOptionEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_option_template_id',
  })
  jobScreeningQuestionOptionTemplateId: string;

  @UuidColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplateId: string;

  // Relations

  @ManyToOne(
    () => JobScreeningQuestionTemplateEntity,
    (template) => template.options,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplate: JobScreeningQuestionTemplateEntity;
}
