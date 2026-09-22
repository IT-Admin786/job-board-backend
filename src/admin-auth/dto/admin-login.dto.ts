import { EmailField, StringField } from '@/shared/decorators';

export class AdminLoginDto {
  @EmailField({
    description: 'Email of the admin',
    example: 'admin@everyspecialchild.com',
  })
  email: string;

  @StringField({
    description: 'Password of the admin',
    example: 'S3curePass!',
  })
  password: string;
}
