import { EmailField, StringField } from '@/shared/decorators';

export class EmailLoginDto {
  @EmailField({
    description: 'Email of the account',
    example: 'jane.smith@everyspecialchild.com',
  })
  email: string;
}

export class LoginDto extends EmailLoginDto {
  @StringField({
    description: 'Password of the account',
    example: 'S3curePass!',
  })
  password: string;
}
