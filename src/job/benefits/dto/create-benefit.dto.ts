import { NameField } from '@/shared/decorators';

export class CreateBenefitDto {
  @NameField({
    description: 'benefit name',
    example: 'Free Snacks',
  })
  name: string;
}
