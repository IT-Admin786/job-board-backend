import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobApplicationQuestionAnswerDto,
  JobApplicationQuestionAnswerResponseDto,
} from '@/job/job-application-question-answers/dto';
import { JobApplicationQuestionAnswersService } from '@/job/job-application-question-answers/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-application-question-answers')
@ApiTags('Job Application Question Answers Admin')
@StaffAuth()
export class JobApplicationQuestionAnswersAdminController {
  constructor(
    private readonly jobApplicationQuestionAnswersService: JobApplicationQuestionAnswersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find screening answers' })
  @ApiPaginationResponse(
    JobApplicationQuestionAnswerResponseDto,
    'Screening answers retrieved',
  )
  async findAll(
    @Query() dto: FindJobApplicationQuestionAnswerDto,
  ): Promise<
    ApiPaginationResponseDto<JobApplicationQuestionAnswerResponseDto>
  > {
    const { data, total } =
      await this.jobApplicationQuestionAnswersService.findAll(dto);

    return {
      success: true,
      message: 'Screening answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobApplicationQuestionAnswerId')
  @ApiOperation({ summary: 'Find a screening answer by id' })
  @ApiSuccessResponse(
    JobApplicationQuestionAnswerResponseDto,
    'Screening answer retrieved',
  )
  async findOneById(
    @UuidParam('jobApplicationQuestionAnswerId')
    jobApplicationQuestionAnswerId: string,
  ): Promise<ApiResponseDto<JobApplicationQuestionAnswerResponseDto>> {
    const jobApplicationQuestionAnswer =
      await this.jobApplicationQuestionAnswersService.findById(
        jobApplicationQuestionAnswerId,
      );

    return {
      success: true,
      message: 'Screening answer retrieved',
      data: jobApplicationQuestionAnswer,
    };
  }
}
