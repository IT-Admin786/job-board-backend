import { DateField, NameField, StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobCategoryResponseDto extends BaseResponseDto {
  @StringField({})
  jobCategoryId: string;

  @NameField({
    example: 'Education',
  })
  name: string;

  @DateField({
    example: '2025-02-02',
    optional: true,
  })
  deactivatedAt?: Date | null;
}
