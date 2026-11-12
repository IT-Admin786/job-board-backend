import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseJobScreeningQuestionEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_screening_question_templates' })
@Index('IDX_JOB_SCREENING_QUESTION_TEMPLATES_DELETED_AT', ['deletedAt'])
export class JobScreeningQuestionTemplateEntity extends BaseJobScreeningQuestionEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_template_id',
  })
  jobScreeningQuestionTemplateId: string;

  @UuidColumn({ name: 'job_profile_id' })
  jobProfileId: string;

  @UuidColumn({ name: 'job_screening_question_type_id', nullable: true })
  jobScreeningQuestionTypeId: string | null;

  // Relations

  @ManyToOne(
    () => JobProfileEntity,
    (profile) => profile.screeningQuestionTemplates,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_profile_id' })
  profile: JobProfileEntity;

  @ManyToOne(
    () => JobScreeningQuestionTypeEntity,
    (type) => type.questionTemplates,
    {
      nullable: true,
      onDelete: 'RESTRICT',
    },
  )
  @JoinColumn({ name: 'job_screening_question_type_id' })
  jobScreeningQuestionType: JobScreeningQuestionTypeEntity | null;
}
