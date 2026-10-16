import {
  CreateEmailTemplateDto,
  CreateEmailTemplateVariableDto,
} from '@/common/email-templates/dto';

export type EmailTemplateCreate = Omit<
  CreateEmailTemplateDto,
  'deactivated' | 'variables'
> & {
  deactivatedAt: Date | null;
};

export type EmailTemplateUpdate = Partial<EmailTemplateCreate>;

export type EmailTemplateVariableCreate = CreateEmailTemplateVariableDto;
