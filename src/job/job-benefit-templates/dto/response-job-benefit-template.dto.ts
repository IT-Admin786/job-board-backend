import { DateField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobBenefitTemplateResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobBenefitTemplateId: string;

  @StringField({ example: 'Health Insurance' })
  name: string;

  @StringField({ example: 'Full medical, dental and vision coverage.' })
  description: string;

  @StringField({
    example: 'Health, dental and vision insurance covered at 100%.',
  })
  content: string;

  @DateField({
    example: '2025-02-02',
    optional: true,
  })
  deactivatedAt?: Date;
}
