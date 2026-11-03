import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, ValidateNested } from 'class-validator';

import { JobScreeningQuestionInputType } from '@/job/job-screening-question-types/types';
import {
  BooleanField,
  JsonNested,
  NumberField,
  StringField,
  UuidField,
} from '@/shared/decorators';
import {
  JobScreeningIdealAnswerItemDto,
  JobScreeningQuestionOptionItemDto,
} from './job-screening-question-item.dto';

export class CreateJobScreeningQuestionDto {
  @UuidField({
    description: 'Id of the job the question belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  jobId: string;

  @UuidField({
    description:
      'Id of the screening question type the question was created from. Kept for reference only',
    example: '123e4567-e89b-12d3-a456-426614174000',
    optional: true,
  })
  jobScreeningQuestionTypeId?: string;

  @StringField({
    description: 'Question to ask the applicant',
    example: 'Are you comfortable working weekends?',
  })
  question: string;

  @StringField({
    description: 'Input type of the answer',
    example: JobScreeningQuestionInputType.BOOLEAN,
    enum: JobScreeningQuestionInputType,
  })
  @IsEnum(JobScreeningQuestionInputType)
  questionInputType: JobScreeningQuestionInputType;

  @BooleanField({
    description: 'Reject the applicant if the answer does not match',
    example: false,
    optional: true,
  })
  dealBreaker?: boolean;

  @BooleanField({
    description: 'Whether the applicant must answer the question',
    example: true,
    optional: true,
  })
  isRequired?: boolean;

  @ApiProperty({
    type: [JobScreeningQuestionOptionItemDto],
    required: false,
    description:
      'Options of a radio or checkbox question. On update the list replaces the current options: ones left out are removed',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => JobScreeningQuestionOptionItemDto)
  options?: JobScreeningQuestionOptionItemDto[];

  @ApiProperty({
    type: [JobScreeningIdealAnswerItemDto],
    required: false,
    description:
      'Exact answers the employer expects. For a numeric range use minValue/maxValue. On update the list replaces the current ideal answers: ones left out are removed',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @JsonNested(() => JobScreeningIdealAnswerItemDto)
  idealAnswers?: JobScreeningIdealAnswerItemDto[];

  @NumberField({
    description:
      'Lowest accepted answer of a numeric question. null for no lower limit',
    example: 2,
    optional: true,
    nullable: true,
  })
  minValue?: number | null;

  @NumberField({
    description:
      'Highest accepted answer of a numeric question. null for no upper limit',
    example: 10,
    optional: true,
    nullable: true,
  })
  maxValue?: number | null;
}
