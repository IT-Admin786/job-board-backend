import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import { NameColumn, StringColumn } from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'job', name: 'job_benefit_templates' })
@Index('IDX_JOB_BENEFIT_TEMPLATES_DELETED_AT', ['deletedAt'])
@Index('UQ_JOB_BENEFIT_TEMPLATES_UNIQUE_NAME', ['name'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
export class JobBenefitTemplateEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'job_benefit_template_id' })
  jobBenefitTemplateId: string;

  @NameColumn({ name: 'name' })
  name: string;

  // A short summary shown when employers choose between templates.
  @StringColumn({ name: 'description' })
  description: string;

  @Column({ name: 'deactivated_at', type: 'timestamp', nullable: true })
  deactivatedAt: Date | null;

  @Column({ name: 'content', type: 'text' })
  content: string;
}
