import { MinLength } from 'class-validator';

import {
  EmailField,
  MobileField,
  NameField,
  StringField,
} from '@/shared/decorators';

// Candidate self sign-up. The role is never taken from the client, it is
// always the candidate role - see ContactsService.signupCandidate().
export class SignupContactDto {
  @EmailField({
    description: 'Email of the candidate, used to log in',
    example: 'jane.doe@gmail.com',
  })
  email: string;

  @StringField({
    description: 'Password for the candidate account',
    example: 'S3curePass!',
  })
  @MinLength(8)
  password: string;

  @NameField({
    description: 'First name of the candidate',
    example: 'Jane',
  })
  firstName: string;

  @NameField({
    description: 'Last name of the candidate',
    example: 'Doe',
    optional: true,
  })
  lastName?: string;

  @MobileField({
    description: 'Mobile number of the candidate',
    example: '5551234567',
    optional: true,
  })
  mobile?: string;
}
