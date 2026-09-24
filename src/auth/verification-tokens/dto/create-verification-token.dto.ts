import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { BooleanField, StringField, UuidField } from '@/shared/decorators';
import { VerificationTokenPurposeEnum } from '@/shared/types';

export class CreateVerificationTokenDto {
  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @StringField({
    description: 'token hash',
    example: 'e2c76b7498b3f76ade1bf67ae914e0cd',
  })
  tokenHash: string;

  @ApiProperty({
    description: 'verification token purpose',
    enum: VerificationTokenPurposeEnum,
    example: VerificationTokenPurposeEnum.EMAIL_VERIFICATION,
  })
  @IsEnum(VerificationTokenPurposeEnum)
  purpose: VerificationTokenPurposeEnum;

  @BooleanField({
    description: 'used',
  })
  used: boolean;
}
