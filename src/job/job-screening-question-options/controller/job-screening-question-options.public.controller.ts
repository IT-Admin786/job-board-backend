import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionOptionPublicDto,
  JobScreeningQuestionOptionResponseDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-screening-question-options')
@ApiTags('Job Screening Question Options Public')
@EmployerAuth()
export class JobScreeningQuestionOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-screening-question-options based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question options retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionOptionPublicDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const { data, total } =
      await this.jobScreeningQuestionOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question options retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionOptionId')
  @ApiOperation({
    summary:
      'Find job-screening-question-option based on job screening question option id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.findById(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Screening question option retrieved',
      data: jobScreeningQuestionOption,
    };
  }
}
