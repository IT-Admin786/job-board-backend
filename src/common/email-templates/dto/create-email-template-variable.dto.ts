import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanField, NameField } from '@/shared/decorators';
import { EmailTemplateVariableTypeEnum } from '@/shared/types';

export class CreateEmailTemplateVariableDto {
  @NameField({
    description: 'Placeholder key used as {{name}} in the template',
    example: 'firstName',
  })
  name: string;

  @ApiPropertyOptional({
    enum: EmailTemplateVariableTypeEnum,
    default: EmailTemplateVariableTypeEnum.TEXT,
  })
  @IsOptional()
  @IsEnum(EmailTemplateVariableTypeEnum)
  type?: EmailTemplateVariableTypeEnum = EmailTemplateVariableTypeEnum.TEXT;

  @BooleanField({
    description: 'Whether a value must be passed when sending (default true)',
    example: true,
    optional: true,
  })
  isRequired?: boolean = true;
}
