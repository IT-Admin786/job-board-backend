import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { BooleanQueryField, UuidField } from '@/shared/decorators';
import { BaseFilterRequestDto } from '@/shared/dto';
import {
  BooleanStatusEnum,
  VerificationTokenPurposeEnum,
} from '@/shared/types';

export class FindVerificationTokenDto extends BaseFilterRequestDto {
  @UuidField({
    description: 'contact id assigned to the verification token',
    optional: true,
  })
  contactId?: string;

  @ApiPropertyOptional({
    description: 'verification token purpose',
    enum: VerificationTokenPurposeEnum,
    example: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
  })
  @IsEnum(VerificationTokenPurposeEnum)
  @IsOptional()
  purpose?: VerificationTokenPurposeEnum;

  @BooleanQueryField({
    description: 'used',
  })
  used?: BooleanStatusEnum;
}
