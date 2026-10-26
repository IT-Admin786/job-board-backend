import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionTypePublicDto,
  JobScreeningQuestionTypeResponseDto,
} from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-screening-question-types')
@ApiTags('Job Screening Question Types Public')
@EmployerAuth()
export class JobScreeningQuestionTypesPublicController {
  constructor(
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-screening-question-types based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-types fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTypePublicDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionTypeEntity>> {
    const { data, total } =
      await this.jobScreeningQuestionTypesService.findAll(dto);

    return {
      success: true,
      message: 'Job-screening-question-types fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTypeId')
  @ApiOperation({
    summary:
      'Find job-screening-question-type based on job screening question type id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type found successfully',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.findById(
        jobScreeningQuestionTypeId,
      );

    return {
      success: true,
      message: 'Job-screening-question-type found successfully',
      data: jobScreeningQuestionType,
    };
  }
}
