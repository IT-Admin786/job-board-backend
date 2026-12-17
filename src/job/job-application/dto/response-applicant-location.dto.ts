import { NumberField, StringField } from '@/shared/decorators';

export class ApplicantLocationResponseDto {
  @StringField({
    description: 'country; usable as the location filter value',
    example: 'USA',
  })
  country: string;

  @NumberField({
    description: 'number of applicants from this country',
    example: 3,
  })
  count: number;
}
