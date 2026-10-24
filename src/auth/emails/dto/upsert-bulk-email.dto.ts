import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  ValidateNested,
} from 'class-validator';

import { IsUniqueEmails } from '@/auth/emails/decorators';
import {
  BooleanField,
  EmailField,
  JsonNested,
  UuidField,
} from '@/shared/decorators';
import { EmailTypeEnum } from '@/shared/types';

export class UpsertEmailItemDto {
  @UuidField({
    description: 'id of an existing email to update, omit it to create one',
    optional: true,
  })
  emailId?: string;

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

  @BooleanField({
    description:
      'whether the email is verified, omit it to keep the current status',
    example: false,
    optional: true,
  })
  verified?: boolean;
}

export class UpsertManyEmailsDto {
  @UuidField({ description: 'contact the emails belong to' })
  contactId: string;

  @ApiProperty({ type: [UpsertEmailItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @IsUniqueEmails()
  @JsonNested(() => UpsertEmailItemDto)
  emails: UpsertEmailItemDto[];
}
