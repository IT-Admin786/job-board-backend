import { EmailField, StringField } from '@/shared/decorators';

export class VerifyEmailDto {
  @StringField({
    description: 'Token from the email verification link',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  token: string;
}

export class ResendEmailVerificationDto {
  @EmailField({
    description: "One of the logged in contact's emails to verify",
    example: 'jane.doe@gmail.com',
  })
  email: string;
}
