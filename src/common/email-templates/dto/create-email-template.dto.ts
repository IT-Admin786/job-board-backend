import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, Length, ValidateNested } from 'class-validator';

import {
  BooleanField,
  JsonNested,
  NameField,
  StringField,
} from '@/shared/decorators';
import { CreateEmailTemplateVariableDto } from './create-email-template-variable.dto';

export class CreateEmailTemplateDto {
  @NameField({
    description: 'Unique name used to send the template',
    example: 'welcome',
  })
  name: string;

  @StringField({
    description: 'What the email is for',
    example: 'Sent after a contact signs up',
    optional: true,
  })
  @Length(1, 255)
  description?: string;

  @StringField({
    description: 'Subject, may contain {{variables}}',
    example: 'Welcome {{firstName}}',
  })
  @Length(1, 255)
  subject: string;

  @StringField({
    description: 'HTML body, may contain {{variables}}',
    example: '<p>Hi {{firstName}}</p>',
    optional: true,
  })
  html?: string;

  @StringField({
    description: 'Plain-text body, may contain {{variables}}',
    example: 'Hi {{firstName}}',
    optional: true,
  })
  text?: string;

  @ApiPropertyOptional({ type: [CreateEmailTemplateVariableDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => CreateEmailTemplateVariableDto)
  variables?: CreateEmailTemplateVariableDto[];

  @BooleanField({
    description: 'Deactivated status of the email template',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
