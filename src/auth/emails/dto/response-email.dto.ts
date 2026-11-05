import { ApiProperty } from '@nestjs/swagger';

import {
  BooleanField,
  DateField,
  EmailField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { EmailTypeEnum } from '@/shared/types';

export class EmailResponseDto extends BaseResponseDto {
  @UuidField({ description: 'email id' })
  emailId: string;

  @UuidField({ description: 'contact id' })
  contactId: string;

  @EmailField({ description: 'email' })
  email: string;

  @DateField({ description: 'verified at', optional: true })
  verifiedAt: Date | null;

  @ApiProperty({
    description: 'email type',
    enum: EmailTypeEnum,
    example: EmailTypeEnum.PERSONAL,
  })
  emailType: EmailTypeEnum;

  @BooleanField({
    description:
      "The contact's primary email. A newly verified email becomes primary only when the contact has no verified primary.",
    example: true,
  })
  isPrimary: boolean;
}
