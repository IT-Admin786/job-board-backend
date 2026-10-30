import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { ProfileSectionEnum } from '@/school/schools/types';
import { BooleanField, NumberField, StringField } from '@/shared/decorators';

export class ProfileSectionCompletionResponseDto {
  @StringField({
    description: 'section id',
    example: ProfileSectionEnum.COMPANY_LOGO,
    enum: ProfileSectionEnum,
  })
  @IsEnum(ProfileSectionEnum)
  id: ProfileSectionEnum;

  @StringField({ description: 'section label', example: 'Company logo' })
  label: string;

  @BooleanField({
    description: 'true when every field of the section is complete',
    example: false,
  })
  isComplete: boolean;

  @NumberField({ description: 'completed fields of the section', example: 0 })
  completedFields: number;

  @NumberField({ description: 'total fields of the section', example: 1 })
  totalFields: number;
}

export class ProfileCompletionResponseDto {
  @NumberField({
    description: 'round(completedFields / totalApplicableFields * 100)',
    example: 71,
  })
  completionPercentage: number;

  @NumberField({ description: 'completed fields', example: 5 })
  completedFields: number;

  @NumberField({ description: 'total applicable fields', example: 7 })
  totalApplicableFields: number;

  @ApiProperty({ type: [ProfileSectionCompletionResponseDto] })
  completedSections: ProfileSectionCompletionResponseDto[];

  @ApiProperty({ type: [ProfileSectionCompletionResponseDto] })
  pendingSections: ProfileSectionCompletionResponseDto[];
}
