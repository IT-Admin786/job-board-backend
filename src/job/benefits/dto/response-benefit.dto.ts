import { ApiProperty } from '@nestjs/swagger';

import { BaseResponseDto } from '@/shared/dto';

export class BenefitResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  benefitId: string;

  @ApiProperty({ example: 'Free Snacks' })
  name: string;
}
