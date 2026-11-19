import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindJobApplicationQuestionAnswerDto,
  JobApplicationQuestionAnswerResponseDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswersService } from '@/job/job-application-question-answers/service';
import { JobsService } from '@/job/jobs/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

// Employer-facing. Scoped to the employer's jobs, and applications in draft
// are left out, the same as the employer applicant views.
@Controller('employer/job-application-question-answers')
@ApiTags('Job Application Question Answers Employer')
@EmployerAuth()
export class JobApplicationQuestionAnswersEmployerController {
  constructor(
    private readonly jobApplicationQuestionAnswersService: JobApplicationQuestionAnswersService,
    private readonly jobsService: JobsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Find screening answers on applications to the employer's jobs",
  })
  @ApiPaginationResponse(
    JobApplicationQuestionAnswerResponseDto,
    'Screening answers retrieved',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindJobApplicationQuestionAnswerDto,
  ): Promise<
    ApiPaginationResponseDto<JobApplicationQuestionAnswerResponseDto>
  > {
    const { data, total } =
      await this.jobApplicationQuestionAnswersService.findAll(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobApplicationQuestionAnswerId')
  @ApiOperation({
    summary:
      "Find a screening answer by id on applications to the employer's jobs",
  })
  @ApiSuccessResponse(
    JobApplicationQuestionAnswerResponseDto,
    'Screening answer retrieved',
  )
  async findOneById(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationQuestionAnswerId')
    jobApplicationQuestionAnswerId: string,
  ): Promise<ApiResponseDto<JobApplicationQuestionAnswerResponseDto>> {
    const jobApplicationQuestionAnswer =
      await this.jobApplicationQuestionAnswersService.findById(
        jobApplicationQuestionAnswerId,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening answer retrieved',
      data: jobApplicationQuestionAnswer,
    };
  }
}
