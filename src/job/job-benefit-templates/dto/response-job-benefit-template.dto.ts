import { ApiProperty } from '@nestjs/swagger';

import { DateField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobBenefitTemplateResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobBenefitTemplateId: string;

  @ApiProperty({ example: 'Health Insurance' })
  name: string;

  @ApiProperty({ example: 'Full medical, dental and vision coverage.' })
  description: string;

  @ApiProperty({
    example: 'Health, dental and vision insurance covered at 100%.',
  })
  content: string;

  @DateField({
    example: '2025-02-02',
    optional: true,
  })
  deactivatedAt?: Date;
}
