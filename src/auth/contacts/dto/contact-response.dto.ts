import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';
import { GenderEnum } from '@/shared/types';

export class ContactResponseDto extends BaseResponseDto {
  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  contactId: string;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'A short bio about the contact' })
  bio: string | null;

  @ApiProperty({ example: 'https://johndoe.com' })
  websiteUrl: string | null;

  @ApiProperty({ example: 'https://johndoe.com/profile' })
  profileUrl: string | null;

  @ApiProperty({ example: 'john.doe@example.com' })
  email: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  emailVerifiedAt: Date | null;

  @ApiProperty({ example: 'john.doe.alt@example.com' })
  alternateEmail: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  alternateEmailVerifiedAt: Date | null;

  @ApiProperty({ example: 'john.doe@work.com' })
  workEmail: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  workEmailVerifiedAt: Date | null;

  @ApiProperty({ example: 'john.doe.alt@work.com' })
  alternateWorkEmail: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  alternateWorkEmailVerifiedAt: Date | null;

  @ApiProperty({ example: '1' })
  mobileCountryCode: string;

  @ApiProperty({ example: '5551234567' })
  mobile: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  mobileVerifiedAt: Date | null;

  @ApiProperty({ example: '1' })
  alternateMobileCountryCode: string | null;

  @ApiProperty({ example: '5559876543' })
  alternateMobile: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  alternateMobileVerifiedAt: Date | null;

  @ApiProperty({ example: '1' })
  workMobileCountryCode: string | null;

  @ApiProperty({ example: '5551112222' })
  workMobile: string | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  workMobileVerifiedAt: Date | null;

  @ApiProperty({ enum: GenderEnum })
  gender: GenderEnum | null;

  @ApiProperty({ example: '1990-01-01' })
  dob: Date | null;

  @ApiProperty({ example: 12 })
  creditsBeyondDegree: number | null;

  @ApiProperty({ example: 0 })
  failedLoginAttempts: number | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  registeredAt: Date | null;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  lastLoggedAt: Date | null;

  @ApiProperty({ example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590' })
  roleId: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  deactivatedAt: Date | null;
}
