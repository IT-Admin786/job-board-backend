import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionOptionPublicDto,
  JobScreeningQuestionOptionResponseDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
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
    'Job-screening-question-options fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionOptionPublicDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionOptionEntity>> {
    const { data, total } =
      await this.jobScreeningQuestionOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Job-screening-question-options fetched successfully',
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
    'Job-screening-question-option found successfully',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.findById(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Job-screening-question-option found successfully',
      data: jobScreeningQuestionOption,
    };
  }
}
