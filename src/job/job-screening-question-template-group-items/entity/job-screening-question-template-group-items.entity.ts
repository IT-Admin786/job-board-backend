import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobScreeningQuestionTemplateGroupEntity } from '@/job/job-screening-question-template-groups/entity';
import { JobScreeningQuestionTemplateEntity } from '@/job/job-screening-question-templates/entity';
import { UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

// Join table between groups and templates - a template can be in several
// groups. Managed through the group endpoints, so it has no module of its own.
@Entity({ schema: 'job', name: 'job_screening_question_template_group_items' })
@Index('IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS_DELETED_AT', [
  'deletedAt',
])
@Index(
  'UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUP_ITEMS',
  ['jobScreeningQuestionTemplateGroupId', 'jobScreeningQuestionTemplateId'],
  {
    unique: true,
    where: 'deleted_at IS NULL',
  },
)
export class JobScreeningQuestionTemplateGroupItemEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_template_group_item_id',
  })
  jobScreeningQuestionTemplateGroupItemId: string;

  @UuidColumn({ name: 'job_screening_question_template_group_id' })
  jobScreeningQuestionTemplateGroupId: string;

  @UuidColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplateId: string;

  // Relations

  @ManyToOne(
    () => JobScreeningQuestionTemplateGroupEntity,
    (group) => group.items,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_screening_question_template_group_id' })
  jobScreeningQuestionTemplateGroup: JobScreeningQuestionTemplateGroupEntity;

  @ManyToOne(
    () => JobScreeningQuestionTemplateEntity,
    (template) => template.groupItems,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_screening_question_template_id' })
  jobScreeningQuestionTemplate: JobScreeningQuestionTemplateEntity;
}
