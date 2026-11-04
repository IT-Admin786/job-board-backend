import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import { JobApplicationActivityPerformerResponseDto } from '@/job/job-application-activities/dto';
import { StringField, UuidField } from '@/shared/decorators';
import { BaseResponseDto } from '@/shared/dto';

export class PublicJobApplicationNoteResponseDto {
  @UuidField({})
  jobApplicationNoteId: string;

  @UuidField({})
  jobApplicationId: string;

  @StringField({
    example: 'Strong React portfolio. Recommend moving to technical interview.',
  })
  note: string;

  @UuidField({})
  createdBy: string;

  @UuidField({ nullable: true })
  updatedBy: string | null;

  @ApiProperty({ type: JobApplicationActivityPerformerResponseDto })
  creator: JobApplicationActivityPerformerResponseDto;

  @ApiProperty({
    type: JobApplicationActivityPerformerResponseDto,
    nullable: true,
  })
  updater: JobApplicationActivityPerformerResponseDto | null;
}

export class JobApplicationNoteResponseDto extends IntersectionType(
  BaseResponseDto,
  PublicJobApplicationNoteResponseDto,
) {}
