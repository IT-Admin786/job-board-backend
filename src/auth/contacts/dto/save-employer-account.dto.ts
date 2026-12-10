import {
  DateField,
  EmailField,
  GenderField,
  MobileField,
  NameField,
  StringField,
  UrlField,
} from '@/shared/decorators';
import { GenderEnum } from '@/shared/types';

export class SaveEmployerAccountDto {
  @EmailField({
    description: 'Work email of the employer',
    example: 'jane.doe@campbell.edu',
  })
  workEmail: string;

  @MobileField({
    description: 'Mobile number of the employer',
    example: '5551234567',
    optional: true,
  })
  mobile?: string;

  @NameField({
    description: 'First name of the employer',
    example: 'Jane',
  })
  firstName: string;

  @NameField({
    description: 'Last name of the employer',
    example: 'Doe',
    optional: true,
  })
  lastName?: string;

  @GenderField({ description: 'Gender of the employer', optional: true })
  gender?: GenderEnum;

  @DateField({
    description: 'Date of birth of the employer',
    example: '1990-01-01',
    optional: true,
  })
  dob?: string;

  @UrlField({
    description: 'Linkedin URL of the employer',
    example: 'https://linkedin.com/in/janedoe',
    optional: true,
  })
  linkedinUrl?: string;

  @StringField({
    description: 'School name, when the school is not in the system yet',
    example: 'Campbell Elementary School',
    optional: true,
  })
  unverifiedSchoolName?: string;
}
