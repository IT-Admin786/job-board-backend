import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { PublicJobScreeningQuestionOptionResponseDto } from '@/job/job-screening-question-options/dto';
import { PublicJobScreeningQuestionTypeResponseDto } from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import { BooleanField, StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobScreeningQuestionResponseDto {
  @UuidField({})
  jobScreeningQuestionId: string;

  @UuidField({})
  jobId: string;

  @UuidField({ nullable: true })
  jobScreeningQuestionTypeId: string | null;

  @StringField({
    example: 'Are you comfortable working weekends?',
    nullable: true,
  })
  customQuestion: string | null;

  @StringField({
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
    nullable: true,
  })
  customQuestionInputType: string | null;

  @BooleanField({ example: false })
  dealBreaker: boolean;

  @BooleanField({ example: true })
  isRequired: boolean;
}

export class JobScreeningQuestionResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobScreeningQuestionResponseDto,
) {}

export class JobScreeningQuestionDetailResponseDto extends JobScreeningQuestionResponseDto {
  @ApiProperty({
    type: PublicJobScreeningQuestionTypeResponseDto,
    nullable: true,
    description: 'null for custom questions',
  })
  jobScreeningQuestionType: PublicJobScreeningQuestionTypeResponseDto | null;

  @ApiProperty({
    type: [PublicJobScreeningQuestionOptionResponseDto],
    description: 'Options of custom questions. Empty for predefined questions',
  })
  options: PublicJobScreeningQuestionOptionResponseDto[];
}
