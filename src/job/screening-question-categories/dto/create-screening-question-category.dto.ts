import { BooleanField, NameField } from '@/shared/decorators';

export class CreateScreeningQuestionCategoryDto {
  @NameField({
    description: 'Name of the screening question category',
    example: 'Experience',
  })
  name: string;

  @BooleanField({
    description: 'Deactivated status of the screening question category',
    example: false,
    optional: true,
  })
  deactivated?: boolean;
}
