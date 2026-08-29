import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  JobContractTypeEnum,
  JobLocationTypeEnum,
  JobPayCycleEnum,
  JobStatusEnum,
} from '@/job/types';
import { BaseResponseDto } from '@/shared/dto';

export class JobResponseDto extends BaseResponseDto {
  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  managerId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  schoolId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobCategoryId: string;

  @ApiProperty({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  addressId: string;

  @ApiProperty({ example: 'Special Education Teacher' })
  title: string;

  @ApiProperty({
    example: 'We are looking for a passionate special education teacher.',
  })
  description: string;

  @ApiPropertyOptional({ example: 2 })
  noOfPositions: number | null;

  @ApiPropertyOptional({ example: 'https://example.com/apply' })
  applyFromUrl: string | null;

  @ApiPropertyOptional({
    enum: JobLocationTypeEnum,
    example: JobLocationTypeEnum.REMOTE,
  })
  locationType: JobLocationTypeEnum | null;

  @ApiPropertyOptional({
    enum: JobContractTypeEnum,
    example: JobContractTypeEnum.FULL_TIME,
  })
  contractType: JobContractTypeEnum | null;

  @ApiPropertyOptional({ example: 40000 })
  minPay: number | null;

  @ApiPropertyOptional({ example: 60000 })
  maxPay: number | null;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.MONTHLY,
  })
  showPayBy: JobPayCycleEnum | null;

  @ApiPropertyOptional({
    enum: JobPayCycleEnum,
    example: JobPayCycleEnum.HOURLY,
  })
  paymentCycle: JobPayCycleEnum | null;

  @ApiPropertyOptional({ example: false })
  urgentlyNeeded: boolean | null;

  @ApiProperty({ enum: JobStatusEnum, example: JobStatusEnum.PENDING })
  status: JobStatusEnum | null;

  @ApiPropertyOptional({ example: 40 })
  expectedHours: number | null;

  @ApiPropertyOptional({ example: '2026-08-01' })
  postedOn: Date | null;

  @ApiPropertyOptional({ example: '2026-09-01' })
  expiresAt: Date | null;
}
