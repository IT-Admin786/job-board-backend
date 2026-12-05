import { ApiProperty, OmitType, PickType } from '@nestjs/swagger';

import { JobApplicationActivityResponseDto } from '@/job/job-application-activities/dto';
import { PublicJobApplicationQuestionAnswerResponseDto } from '@/job/job-application-question-answers/dto';
import { PublicJobScreeningQuestionResponseDto } from '@/job/job-screening-questions/dto';
import { JobResponseDto } from '@/job/jobs/dto';
import { JobApplicationStatusEnum } from '@/job/types';
import { DateField, StringField } from '@/shared/decorators';
import {
  ApplicantAttachmentResponseDto,
  ApplicantDetailsResponseDto,
} from './response-applicant-details.dto';
import {
  CandidateApplicationAddressResponseDto,
  CandidateApplicationSchoolResponseDto,
} from './response-candidate-application.dto';

export class CandidateApplicationAttachmentResponseDto extends ApplicantAttachmentResponseDto {
  @DateField({
    description: 'uploaded at',
    example: '2026-07-18T14:34:00.000Z',
  })
  createdAt: Date;
}

export class CandidateApplicationDetailsJobResponseDto extends PickType(
  JobResponseDto,
  [
    'jobId',
    'title',
    'slug',
    'locationType',
    'contractType',
    'minPay',
    'maxPay',
    'showPayBy',
    'doNotDisclosePay',
    'paymentCycle',
    'status',
  ] as const,
) {
  @ApiProperty({
    type: CandidateApplicationSchoolResponseDto,
    nullable: true,
  })
  school: CandidateApplicationSchoolResponseDto | null;

  @ApiProperty({
    type: CandidateApplicationAddressResponseDto,
    nullable: true,
  })
  address: CandidateApplicationAddressResponseDto | null;
}

export class CandidateApplicationAnswerResponseDto extends PickType(
  PublicJobApplicationQuestionAnswerResponseDto,
  ['jobApplicationQuestionAnswerId', 'answerLabel', 'answerValue'] as const,
) {}

export class CandidateApplicationScreeningQuestionResponseDto extends PickType(
  PublicJobScreeningQuestionResponseDto,
  ['jobScreeningQuestionId', 'question', 'questionInputType'] as const,
) {
  @ApiProperty({
    type: [CandidateApplicationAnswerResponseDto],
    description: 'the answers given; more than one for multiple choice',
  })
  applicationAnswers: CandidateApplicationAnswerResponseDto[];
}

export class CandidateApplicationTimelineStepResponseDto extends PickType(
  JobApplicationActivityResponseDto,
  ['jobApplicationActivityId', 'activityType', 'createdAt'] as const,
) {
  @StringField({
    description: 'status the application moved to; null for the reviewed step',
    example: JobApplicationStatusEnum.SHORTLISTED,
    enum: JobApplicationStatusEnum,
    nullable: true,
  })
  status: JobApplicationStatusEnum | null;
}

export class CandidateApplicationDetailsResponseDto extends OmitType(
  ApplicantDetailsResponseDto,
  ['job', 'reviewer', 'profilePicture', 'resume', 'coverLetter'] as const,
) {
  @ApiProperty({
    type: CandidateApplicationAttachmentResponseDto,
    nullable: true,
  })
  resume: CandidateApplicationAttachmentResponseDto | null;

  @ApiProperty({
    type: CandidateApplicationAttachmentResponseDto,
    nullable: true,
  })
  coverLetter: CandidateApplicationAttachmentResponseDto | null;

  @ApiProperty({ type: CandidateApplicationDetailsJobResponseDto })
  job: CandidateApplicationDetailsJobResponseDto;

  @ApiProperty({
    type: [CandidateApplicationScreeningQuestionResponseDto],
    description: 'answered screening questions, in the order they were asked',
  })
  screeningQuestions: CandidateApplicationScreeningQuestionResponseDto[];

  @ApiProperty({
    type: [CandidateApplicationTimelineStepResponseDto],
    description: 'applied, reviewed and status changes, oldest first',
  })
  timeline: CandidateApplicationTimelineStepResponseDto[];
}
