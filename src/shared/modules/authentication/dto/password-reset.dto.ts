import { MinLength } from 'class-validator';

import { EmailField, StringField } from '@/shared/decorators';

export class ForgotPasswordDto {
  @EmailField({
    description: 'Email of the account to send the password reset link to',
    example: 'jane.doe@gmail.com',
  })
  email: string;
}

export class ResetPasswordDto {
  @StringField({
    description: 'Token from the password reset link',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  token: string;

  // Same rule as SignupContactDto.password.
  @StringField({
    description: 'New password for the account',
    example: 'N3wS3curePass!',
  })
  @MinLength(8)
  password: string;
}
