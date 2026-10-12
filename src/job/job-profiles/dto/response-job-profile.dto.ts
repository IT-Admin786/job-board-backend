import { ApiProperty } from '@nestjs/swagger';

import { DateField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @ApiProperty({ example: 'Software Engineer' })
  name: string;

  @DateField({
    example: '2025-02-02',
    optional: true,
  })
  deactivatedAt?: Date | null;
}
