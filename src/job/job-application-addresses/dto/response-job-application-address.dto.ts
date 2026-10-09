import { ApiProperty, OmitType } from '@nestjs/swagger';

import { BaseAddressResponseDto } from '@/shared/dto';

export class JobApplicationAddressResponseDto extends OmitType(
  BaseAddressResponseDto,
  ['label'],
) {
  @ApiProperty({})
  jobApplicationAddressId: string;

  @ApiProperty({})
  jobApplicationId: string;

  @ApiProperty({ example: 'US' })
  countryCode: string;

  @ApiProperty({ example: 'NY', nullable: true })
  stateCode: string | null;
}
