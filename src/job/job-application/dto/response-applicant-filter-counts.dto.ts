import { ApiProperty } from '@nestjs/swagger';

import { JobApplicationStatusEnum } from '@/job/types';
import { BooleanField, NumberField, StringField } from '@/shared/decorators';

export class ApplicantStageCountResponseDto {
  @StringField({
    example: JobApplicationStatusEnum.APPLIED,
    enum: JobApplicationStatusEnum,
  })
  value: JobApplicationStatusEnum;

  @NumberField({ description: 'number of matching applicants', example: 10 })
  count: number;
}

export class ApplicantBooleanCountResponseDto {
  @BooleanField({ example: true })
  value: boolean;

  @NumberField({ description: 'number of matching applicants', example: 10 })
  count: number;
}

export class ApplicantLocationCountResponseDto {
  @StringField({ example: 'Austin' })
  value: string;

  @NumberField({ description: 'number of matching applicants', example: 10 })
  count: number;
}

// Each list counts with every filter applied except its own, so an option's
// count is how many applicants the list shows after selecting it.
export class ApplicantFilterCountsResponseDto {
  @ApiProperty({
    type: [ApplicantStageCountResponseDto],
    description: 'every stage except draft, in workflow order, zeros included',
  })
  stage: ApplicantStageCountResponseDto[];

  @ApiProperty({
    type: [ApplicantBooleanCountResponseDto],
    description: 'true then false, zeros included; unanswered are not counted',
  })
  isAuthorizedToWork: ApplicantBooleanCountResponseDto[];

  @ApiProperty({
    type: [ApplicantBooleanCountResponseDto],
    description: 'true then false, zeros included; unanswered are not counted',
  })
  willingToRelocate: ApplicantBooleanCountResponseDto[];

  @ApiProperty({
    type: [ApplicantLocationCountResponseDto],
    description:
      'locations of the applicants matching the other filters, alphabetical. A location from GET employer/jobs/applicants/locations that is missing here may still match applicants (e.g. a state that only applicants with a city in it pass the other filters), so do not treat a missing option as 0',
  })
  location: ApplicantLocationCountResponseDto[];
}
