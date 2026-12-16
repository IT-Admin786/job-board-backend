import { EmailField, MobileField, NameField } from '@/shared/decorators';

// What an application must have before it can be submitted. The create
// request extends it, and drafts are checked against it on submission.
export class SubmitJobApplicationDto {
  @NameField({
    example: 'Irshad',
  })
  firstName: string;

  @NameField({
    example: 'Kurawale',
  })
  lastName: string;

  @EmailField({
    example: 'irshad.kurawale@gmail.com',
  })
  email: string;

  @MobileField({
    example: '5432987654',
  })
  primaryMobile: string;
}
