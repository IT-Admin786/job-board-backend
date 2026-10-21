import {
  BooleanField,
  DateField,
  EmailField,
  MobileField,
  NameField,
  StringField,
  UuidField,
} from '@/shared/decorators';

export class CreateContactEmploymentHistoryDto {
  @UuidField({
    description: 'School id, when the school exists in the system',
    example: 'f759f5f3-8e13-4ca1-8555-7c3386db6590',
    optional: true,
  })
  schoolId?: string;

  @NameField({
    description: 'Name of the school',
    example: 'Campbell Elementary School',
  })
  schoolName: string;

  @NameField({
    description: 'Job title',
    example: 'Math Teacher',
  })
  title: string;

  @StringField({
    description: 'Employer address line 1',
    example: '123 Main Street',
    optional: true,
  })
  employerAddressLine1?: string;

  @StringField({
    description: 'Employer address line 2',
    example: 'Suite 4',
    optional: true,
  })
  employerAddressLine2?: string;

  @NameField({
    description: 'Employer name',
    example: 'Campbell School District',
    optional: true,
  })
  employerName?: string;

  @StringField({
    description: 'Employer state',
    example: 'New Jersey',
    optional: true,
  })
  employerState?: string;

  @StringField({
    description: 'Employer city',
    example: 'Metuchen',
    optional: true,
  })
  employerCity?: string;

  @StringField({
    description: 'Employer zipcode',
    example: '08840',
    optional: true,
  })
  employerZipcode?: string;

  @MobileField({
    description: 'Employer mobile number',
    example: '5551234567',
    optional: true,
  })
  employerMobile?: string;

  @EmailField({
    description: 'Employer email',
    example: 'hr@campbell.edu',
    optional: true,
  })
  employerEmail?: string;

  @NameField({
    description: 'Supervisor name',
    example: 'Jane Doe',
    optional: true,
  })
  supervisorName?: string;

  @MobileField({
    description: 'Supervisor mobile number',
    example: '5559876543',
    optional: true,
  })
  supervisorMobile?: string;

  @EmailField({
    description: 'Supervisor email',
    example: 'jane.doe@campbell.edu',
    optional: true,
  })
  supervisorEmail?: string;

  @DateField({
    description: 'Start date',
    example: '2020-01-01',
  })
  fromDate: string;

  @DateField({
    description: 'End date',
    example: '2023-06-30',
    optional: true,
  })
  toDate?: string;

  @BooleanField({
    description: 'Whether the employer may be contacted',
    example: true,
    optional: true,
  })
  canContactEmployer?: boolean;

  @StringField({
    description: 'Reason for leaving',
    example: 'Relocated',
    optional: true,
  })
  reasonForLeaving?: string;

  @StringField({
    description: 'Description of the role',
    example: 'Taught algebra and geometry to grades 6-8',
    optional: true,
  })
  description?: string;

  @BooleanField({
    description: 'Whether the contact currently works here',
    example: false,
    optional: true,
  })
  currentlyWorking?: boolean;
}
