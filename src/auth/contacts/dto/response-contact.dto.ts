import { ApiProperty } from '@nestjs/swagger';

import { EmailResponseDto } from '@/auth/emails/dto';
import { MobileNumberResponseDto } from '@/auth/mobile-numbers/dto';
import { RoleResponseDto } from '@/auth/roles/dto';
import { PreferredContactMethod } from '@/job/job-application/types';
import {
  DateField,
  DateWithTimeZoneField,
  GenderField,
  NameField,
  StringField,
  UrlField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';
import { GenderEnum } from '@/shared/types';

export class ContactResponseDto extends BaseResponseDto {
  @UuidField({})
  contactId: string;

  @NameField({ example: 'John' })
  firstName: string;

  @NameField({ example: 'Doe' })
  lastName: string | null;

  @NameField({ example: 'SPED' })
  bio: string | null;

  @UrlField({ example: 'https://linkedin.com/in/johndoe' })
  linkedinUrl: string | null;

  @UrlField({ example: 'https://johndoe.com' })
  websiteUrl: string | null;

  @UrlField({ example: 'https://johndoe.com/profile' })
  profileUrl: string | null;

  @GenderField({})
  gender: GenderEnum | null;

  @StringField({
    example: PreferredContactMethod.EMAIL,
    enum: PreferredContactMethod,
    nullable: true,
  })
  preferredContactMethod: PreferredContactMethod | null;

  @DateField({ example: '1990-01-01' })
  dob: Date | null;

  @ApiProperty({ example: 12 })
  creditsBeyondDegree: number | null;

  @ApiProperty({ example: 0 })
  failedLoginAttempts: number | null;

  @DateWithTimeZoneField({ example: '2026-01-01T00:00:00.000Z' })
  registeredAt: Date | null;

  @DateWithTimeZoneField({ example: '2026-01-01T00:00:00.000Z' })
  lastLoggedAt: Date | null;

  @UuidField({})
  roleId: string;

  @DateWithTimeZoneField({ example: '2026-01-01T00:00:00.000Z' })
  deactivatedAt: Date | null;

  // Do Not Disturb is on when this is set: show it and disable mailing and
  // calling the contact.
  @DateWithTimeZoneField({ example: '2026-01-01T00:00:00.000Z' })
  dndAt: Date | null;
}

export class ContactResponseWithRelationsDto extends ContactResponseDto {
  @ApiProperty({})
  role: RoleResponseDto | null;

  @ApiProperty({ type: [EmailResponseDto] })
  emails: EmailResponseDto[] | null;

  @ApiProperty({ type: [MobileNumberResponseDto] })
  mobiles: MobileNumberResponseDto[] | null;
}
