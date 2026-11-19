import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApplicantJobScreeningQuestionResponseDto } from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { ApiSuccessArrayResponse, UuidParam } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

// Public, applicant-facing. Unauthenticated, like the job application endpoints.
@Controller('jobs/:jobId/screening-questions')
@ApiTags('Job Screening Questions Public')
export class JobScreeningQuestionsPublicController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find the screening questions of an open job' })
  @ApiSuccessArrayResponse(ApplicantJobScreeningQuestionResponseDto)
  async findAll(
    @UuidParam('jobId') jobId: string,
  ): Promise<ApiResponseDto<ApplicantJobScreeningQuestionResponseDto[]>> {
    const jobScreeningQuestions =
      await this.jobScreeningQuestionsService.findForApplicant(jobId);

    return {
      success: true,
      message: 'Screening questions retrieved',
      data: jobScreeningQuestions,
    };
  }
}
