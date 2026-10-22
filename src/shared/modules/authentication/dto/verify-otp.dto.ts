import { EmailField, MobileField, NumberField } from '@/shared/decorators';

class OtpDto {
  @NumberField({
    description: 'Otp',
    example: 123456,
  })
  otp: number;
}

export class VerifyEmailLoginDto extends OtpDto {
  @EmailField({
    description: 'Email of the account',
    example: 'jane.smith@everyspecialchild.com',
  })
  email: string;
}

export class VerifyPhoneLoginDto extends OtpDto {
  @MobileField({
    description: 'Phone number of the account',
    example: '+12345678980',
  })
  phone: string;
}
