import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionTypeOptionPublicDto,
  JobScreeningQuestionTypeOptionResponseDto,
} from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-screening-question-type-options')
@ApiTags('Job Screening Question Type Options Public')
@EmployerAuth()
export class JobScreeningQuestionTypeOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionTypeOptionsService: JobScreeningQuestionTypeOptionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-screening-question-type-options based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type options retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTypeOptionPublicDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTypeOptionResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTypeOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question type options retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTypeOptionId')
  @ApiOperation({
    summary:
      'Find job-screening-question-type-option based on job screening question type option id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type option retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeOptionResponseDto>> {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionsService.findById(
        jobScreeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option retrieved',
      data: jobScreeningQuestionTypeOption,
    };
  }
}
