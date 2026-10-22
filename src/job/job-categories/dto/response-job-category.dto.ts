import { IntersectionType } from '@nestjs/swagger';

import { DateField, NameField, StringField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

// The job category fields shown wherever a category is embedded in another
// resource's response.
export class PublicJobCategoryResponseDto {
  @StringField({})
  jobCategoryId: string;

  @NameField({
    example: 'Education',
  })
  name: string;
}

export class JobCategoryResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobCategoryResponseDto,
) {
  @DateField({
    example: '2025-02-02',
    nullable: true,
  })
  deactivatedAt: Date | null;
}
