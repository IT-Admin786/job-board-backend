import {
  Check,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import {
  DateColumn,
  NameColumn,
  StringColumn,
  TextColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';

@Entity({ schema: 'common', name: 'email_templates' })
@Index('IDX_EMAIL_TEMPLATES_DELETED_AT', ['deletedAt'])
@Index('UQ_EMAIL_TEMPLATES_UNIQUE_NAME', ['name'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Check('CHK_EMAIL_TEMPLATES_BODY', `"html" IS NOT NULL OR "text" IS NOT NULL`)
export class EmailTemplateEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'email_template_id' })
  emailTemplateId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @StringColumn({ name: 'description', nullable: true })
  description: string | null;

  @StringColumn({ name: 'subject' })
  subject: string;

  @TextColumn({ name: 'html', nullable: true })
  html: string | null;

  @TextColumn({ name: 'text', nullable: true })
  text: string | null;

  @DateColumn({ name: 'deactivated_at', nullable: true })
  deactivatedAt: Date | null;

  // Relations

  @OneToMany(
    () => EmailTemplateVariableEntity,
    (variable) => variable.emailTemplate,
  )
  variables: EmailTemplateVariableEntity[];
}
