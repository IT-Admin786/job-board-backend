import { ApiProperty } from '@nestjs/swagger';

import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { VerificationTokenPurposeEnum } from '@/shared/types';

export class VerificationTokenResponseDto extends BaseResponseDto {
  @UuidField({
    description: 'verification token id',
  })
  verificationTokenId: string;

  @UuidField({
    description: 'contact id',
  })
  contactId: string;

  @StringField({
    description: 'token hash',
  })
  tokenHash: string;

  @ApiProperty({
    description: 'verification token purpose',
    enum: VerificationTokenPurposeEnum,
  })
  purpose: VerificationTokenPurposeEnum;

  @DateField({
    description: 'used at',
  })
  usedAt: Date | null;
}
