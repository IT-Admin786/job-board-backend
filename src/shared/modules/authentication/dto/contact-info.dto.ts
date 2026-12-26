import { EmailField, NumberField, UuidField } from '@/shared/decorators';

export class SendContactInfoOtpDto {
  // Never selects the contact: only compared with the signed-in one. With a
  // candidate and an employer signed in on one browser, the candidate is used.
  @UuidField({
    description:
      'contactId of the profile being edited. Refused with a 409 when another account is signed in. Recommended for employers.',
    optional: true,
  })
  contactId?: string;

  @EmailField({
    description: 'New email, the otp is sent to it',
    example: 'jane.doe@gmail.com',
  })
  email: string;
}

export class VerifyContactInfoOtpDto extends SendContactInfoOtpDto {
  @NumberField({ description: 'Otp', example: 123456 })
  otp: number;
}
