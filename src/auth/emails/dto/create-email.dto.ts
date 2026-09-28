import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanField, EmailField, UuidField } from '@/shared/decorators';
import { EmailTypeEnum } from '@/shared/types';

export class CreateEmailDto {
  @EmailField({
    description: 'email',
    example: 'example@email.com',
  })
  email: string;

  @ApiPropertyOptional({
    description: 'email type',
    enum: EmailTypeEnum,
    example: EmailTypeEnum.PERSONAL,
  })
  @IsEnum(EmailTypeEnum)
  @IsOptional()
  emailType?: EmailTypeEnum;

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @BooleanField({ description: 'verified' })
  verified: boolean;
}
