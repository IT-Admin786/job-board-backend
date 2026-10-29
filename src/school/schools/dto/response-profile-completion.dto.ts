import { ApiProperty } from '@nestjs/swagger';

import { ProfileSectionEnum } from '@/school/schools/types';

export class ProfileSectionCompletionResponseDto {
  @ApiProperty({ enum: ProfileSectionEnum, example: 'company_logo' })
  id: ProfileSectionEnum;

  @ApiProperty({ example: 'Company logo' })
  label: string;

  @ApiProperty({ example: false })
  isComplete: boolean;

  @ApiProperty({ example: 0 })
  completedFields: number;

  @ApiProperty({ example: 1 })
  totalFields: number;
}

export class ProfileCompletionResponseDto {
  @ApiProperty({ example: 75 })
  completionPercentage: number;

  @ApiProperty({ example: 6 })
  completedFields: number;

  @ApiProperty({ example: 8 })
  totalApplicableFields: number;

  @ApiProperty({ type: [ProfileSectionCompletionResponseDto] })
  completedSections: ProfileSectionCompletionResponseDto[];

  @ApiProperty({ type: [ProfileSectionCompletionResponseDto] })
  pendingSections: ProfileSectionCompletionResponseDto[];
}
