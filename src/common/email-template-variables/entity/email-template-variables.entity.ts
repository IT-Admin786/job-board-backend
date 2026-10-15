import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { EmailTemplateEntity } from '@/common/email-templates/entity';
import {
  BooleanColumn,
  EnumColumn,
  NameColumn,
  UuidColumn,
} from '@/shared/decorators';
import { BaseEntity } from '@/shared/entity';
import { EmailTemplateVariableTypeEnum } from '@/shared/types';

@Entity({ schema: 'common', name: 'email_template_variables' })
@Index('IDX_EMAIL_TEMPLATE_VARIABLES_DELETED_AT', ['deletedAt'])
@Index('IDX_EMAIL_TEMPLATE_VARIABLES_EMAIL_TEMPLATE_ID', ['emailTemplateId'])
@Index(
  'UQ_EMAIL_TEMPLATE_VARIABLES_TEMPLATE_NAME',
  ['emailTemplateId', 'name'],
  {
    unique: true,
    where: `"deleted_at" IS NULL`,
  },
)
export class EmailTemplateVariableEntity extends BaseEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'email_template_variable_id' })
  emailTemplateVariableId: string;

  @UuidColumn({ name: 'email_template_id' })
  emailTemplateId: string;

  @NameColumn({ name: 'name' })
  name: string;

  @EnumColumn({
    name: 'type',
    enum: EmailTemplateVariableTypeEnum,
    default: EmailTemplateVariableTypeEnum.TEXT,
  })
  type: EmailTemplateVariableTypeEnum;

  @BooleanColumn({ name: 'is_required', default: true })
  isRequired: boolean;

  // Relations

  @ManyToOne(() => EmailTemplateEntity, (template) => template.variables, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'email_template_id' })
  emailTemplate: EmailTemplateEntity;
}
