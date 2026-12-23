import { ApiProperty, PickType } from '@nestjs/swagger';

import { ContactEmploymentHistoryResponseDto } from '@/auth/contact-employment-histories/dto';
import { EmailResponseDto } from '@/auth/emails/dto';
import { MobileNumberResponseDto } from '@/auth/mobile-numbers/dto';
import { SchoolResponseDto } from '@/school/schools/dto';
import { StringField } from '@/shared/decorators';
import { ContactResponseDto } from './response-contact.dto';

export class EmployerProfileEmailResponseDto extends PickType(
  EmailResponseDto,
  ['emailId', 'email', 'isPrimary'] as const,
) {}

export class EmployerProfileMobileResponseDto extends PickType(
  MobileNumberResponseDto,
  ['mobileId', 'mobile', 'isPrimary'] as const,
) {}

export class EmployerProfileSchoolResponseDto extends PickType(
  SchoolResponseDto,
  [
    'schoolId',
    'name',
    'slug',
    'logoUrl',
    'website',
    'sector',
    'type',
    'studentCount',
  ] as const,
) {}

export class EmployerProfileEmploymentHistoryResponseDto extends PickType(
  ContactEmploymentHistoryResponseDto,
  [
    'contactEmploymentHistoryId',
    'title',
    'schoolName',
    'employerName',
    'fromDate',
    'toDate',
    'currentlyWorking',
  ] as const,
) {}

export class EmployerProfileResponseDto extends PickType(ContactResponseDto, [
  'contactId',
  'firstName',
  'lastName',
  'bio',
  'profileUrl',
  'linkedinUrl',
] as const) {
  @StringField({
    description: 'school name the employer typed, when it is not in the system',
    example: 'Campbell Elementary School',
    nullable: true,
  })
  unverifiedSchoolName: string | null;

  @ApiProperty({ type: [EmployerProfileEmailResponseDto] })
  emails: EmployerProfileEmailResponseDto[] | null;

  @ApiProperty({ type: [EmployerProfileMobileResponseDto] })
  mobiles: EmployerProfileMobileResponseDto[] | null;

  @ApiProperty({ type: EmployerProfileSchoolResponseDto, nullable: true })
  school: EmployerProfileSchoolResponseDto | null;

  @ApiProperty({ type: [EmployerProfileEmploymentHistoryResponseDto] })
  employmentHistories: EmployerProfileEmploymentHistoryResponseDto[] | null;
}
