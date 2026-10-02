import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMinSize, IsEmail, IsEnum, IsOptional } from 'class-validator';

import {
  BooleanField,
  EmailField,
  StringArrayField,
  UuidField,
} from '@/shared/decorators';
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

export class CreateManyEmailsDto {
  @StringArrayField({
    description: 'emails',
  })
  @IsEmail({}, { each: true })
  @ArrayMinSize(1)
  emails: string[];

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @BooleanField({ description: 'verified' })
  verified: boolean;
}
