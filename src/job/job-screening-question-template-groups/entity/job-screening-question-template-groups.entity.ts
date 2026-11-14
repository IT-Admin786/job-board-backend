import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobScreeningQuestionTemplateGroupItemEntity } from '@/job/job-screening-question-template-group-items/entity';
import { NameColumn, TextColumn, UuidColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

// Groups similar screening question templates of a job profile, so the
// employer can pick the questions to add to a job from a group.
@Entity({ schema: 'job', name: 'job_screening_question_template_groups' })
@Index('IDX_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS_DELETED_AT', ['deletedAt'])
@Index('UQ_JOB_SCREENING_QUESTION_TEMPLATE_GROUPS', ['jobProfileId', 'name'], {
  unique: true,
  where: 'deleted_at IS NULL',
})
export class JobScreeningQuestionTemplateGroupEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'job_screening_question_template_group_id',
  })
  jobScreeningQuestionTemplateGroupId: string;

  @UuidColumn({ name: 'job_profile_id' })
  jobProfileId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @TextColumn({ name: 'description', nullable: true })
  description: string | null;

  // Relations

  @ManyToOne(
    () => JobProfileEntity,
    (profile) => profile.screeningQuestionTemplateGroups,
    {
      nullable: false,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'job_profile_id' })
  profile: JobProfileEntity;

  @OneToMany(
    () => JobScreeningQuestionTemplateGroupItemEntity,
    (item) => item.jobScreeningQuestionTemplateGroup,
  )
  items: JobScreeningQuestionTemplateGroupItemEntity[];
}
