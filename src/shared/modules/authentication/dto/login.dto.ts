import { EmailField, StringField } from '@/shared/decorators';

export class LoginDto {
  @EmailField({
    description: 'Email of the account',
    example: 'jane.smith@everyspecialchild.com',
  })
  email: string;

  @StringField({
    description: 'Password of the account',
    example: 'S3curePass!',
  })
  password: string;
}
