import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanField, NameField } from '@/shared/decorators';
import { MailTemplateVariableTypeEnum } from '@/shared/types';

export class CreateEmailTemplateVariableDto {
  @NameField({
    description: 'Placeholder key used as {{name}} in the template',
    example: 'firstName',
  })
  name: string;

  @ApiPropertyOptional({
    enum: MailTemplateVariableTypeEnum,
    default: MailTemplateVariableTypeEnum.TEXT,
  })
  @IsOptional()
  @IsEnum(MailTemplateVariableTypeEnum)
  type?: MailTemplateVariableTypeEnum = MailTemplateVariableTypeEnum.TEXT;

  @BooleanField({
    description: 'Whether a value must be passed when sending (default true)',
    example: true,
    optional: true,
  })
  isRequired?: boolean = true;
}
