import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { JobProfileScreeningQuestionIdealAnswerResponseDto } from '@/job/job-profile-screening-question-ideal-answers/dto';
import { JobProfileResponseDto } from '@/job/job-profiles/dto';
import { ScreeningQuestionResponseDto } from '@/job/screening-questions/dto';
import {
  BooleanField,
  DateField,
  NumberField,
  UuidField,
} from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class JobProfileScreeningQuestionResponseDto extends BaseResponseDto {
  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileScreeningQuestionId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  screeningQuestionId: string;

  @UuidField({ example: '40d625c5-3af1-46ee-8ab9-4414825fb7c6' })
  jobProfileId: string;

  @BooleanField({ example: false })
  dealBreaker: boolean;

  @BooleanField({ example: false })
  isRequired: boolean;

  @NumberField({ example: 2, nullable: true })
  minValue: number | null;

  @NumberField({ example: 10, nullable: true })
  maxValue: number | null;

  @ApiProperty({ type: JobProfileResponseDto })
  profile: JobProfileResponseDto;

  @ApiProperty({ type: ScreeningQuestionResponseDto })
  screeningQuestion: ScreeningQuestionResponseDto;

  @ApiPropertyOptional({
    type: [JobProfileScreeningQuestionIdealAnswerResponseDto],
    description:
      'Only returned by update, when the ideal answers were replaced',
  })
  idealAnswers?: JobProfileScreeningQuestionIdealAnswerResponseDto[];

  @DateField({ example: '2025-02-02' })
  deactivatedAt: Date | null;
}
