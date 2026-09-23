import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanQueryField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import { BooleanStatusEnum, EmailTypeEnum } from '@/shared/types';

export class FindEmailDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'contact id assigned to the contact',
    optional: true,
  })
  contactId?: string;

  @ApiPropertyOptional({
    description: 'email type',
    enum: EmailTypeEnum,
    example: EmailTypeEnum.PERSONAL,
  })
  @IsEnum(EmailTypeEnum)
  @IsOptional()
  emailType?: EmailTypeEnum;

  @BooleanQueryField({
    description: 'verified',
    example: BooleanStatusEnum.ALL,
    optional: true,
  })
  verified: BooleanStatusEnum;
}
