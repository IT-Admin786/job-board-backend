import { NumberField, UuidField } from '@/shared/decorators';

export class ApplicantNavigationResponseDto {
  @UuidField({
    description:
      'previous applicant in the filtered list; null at the start or when the applicant is not in the list',
    type: 'string',
    nullable: true,
  })
  previousJobApplicationId: string | null;

  @UuidField({
    description:
      'next applicant in the filtered list; null at the end or when the applicant is not in the list',
    type: 'string',
    nullable: true,
  })
  nextJobApplicationId: string | null;

  @NumberField({
    description:
      '1-based position in the filtered list; null when the applicant does not match the filters',
    example: 1,
    type: 'number',
    nullable: true,
  })
  position: number | null;

  @NumberField({ description: 'number of matching applicants', example: 1 })
  total: number;
}
