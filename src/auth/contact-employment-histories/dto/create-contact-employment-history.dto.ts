import { IsEmail } from 'class-validator';

import {
  BooleanField,
  DateField,
  MobileField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateContactEmploymentHistoryDto {
  @UuidField({ description: 'contact the employment history belongs to' })
  contactId: string;

  @UuidField({
    description: 'school, its name is used when schoolName is not sent',
    optional: true,
    nullable: true,
  })
  schoolId?: string | null;

  @NameField({
    description: 'name of the school, required when schoolId is not sent',
    example: 'Campbell Elementary School',
    optional: true,
  })
  schoolName?: string;

  @NameField({ description: 'job title', example: 'Science Teacher' })
  title: string;

  @NameField({
    description: 'employer name',
    example: 'Campbell School District',
    optional: true,
    nullable: true,
    minLength: 1,
  })
  employerName?: string | null;

  @StringField({
    description: 'employer address line 1',
    example: '221B Baker Street',
    optional: true,
    nullable: true,
  })
  employerAddressLine1?: string | null;

  @StringField({
    description: 'employer address line 2',
    example: 'Suite 4',
    optional: true,
    nullable: true,
  })
  employerAddressLine2?: string | null;

  @StringField({
    description: 'employer city',
    example: 'New York',
    optional: true,
    nullable: true,
  })
  employerCity?: string | null;

  @StringField({
    description: 'employer state',
    example: 'New York',
    optional: true,
    nullable: true,
  })
  employerState?: string | null;

  @StringField({
    description: 'employer zipcode',
    example: '10001',
    optional: true,
    nullable: true,
  })
  employerZipcode?: string | null;

  @MobileField({
    description: 'employer mobile',
    example: '8767876789',
    optional: true,
    nullable: true,
  })
  employerMobile?: string | null;

  @StringField({
    description: 'employer email',
    example: 'hr@school.com',
    optional: true,
    nullable: true,
  })
  @IsEmail()
  employerEmail?: string | null;

  @NameField({
    description: 'supervisor name',
    example: 'Jane Doe',
    optional: true,
    nullable: true,
    minLength: 1,
  })
  supervisorName?: string | null;

  @MobileField({
    description: 'supervisor mobile',
    example: '8767876789',
    optional: true,
    nullable: true,
  })
  supervisorMobile?: string | null;

  @StringField({
    description: 'supervisor email',
    example: 'jane@school.com',
    optional: true,
    nullable: true,
  })
  @IsEmail()
  supervisorEmail?: string | null;

  @DateField({ description: 'start date', example: '2020-01-01' })
  fromDate: string;

  @DateField({
    description: 'end date, ignored when currently working',
    example: '2022-12-31',
    optional: true,
    nullable: true,
  })
  toDate?: string | null;

  @BooleanField({
    description: 'whether the contact currently works here',
    example: false,
    optional: true,
    nullable: true,
  })
  currentlyWorking?: boolean | null;

  @BooleanField({
    description: 'whether the employer may be contacted',
    example: true,
    optional: true,
  })
  canContactEmployer?: boolean;

  @StringField({
    description: 'reason for leaving',
    example: 'Relocation',
    optional: true,
    nullable: true,
  })
  reasonForLeaving?: string | null;

  @StringField({
    description: 'description of the role',
    example: 'Taught science to grades 6-8',
    optional: true,
    nullable: true,
  })
  description?: string | null;
}
