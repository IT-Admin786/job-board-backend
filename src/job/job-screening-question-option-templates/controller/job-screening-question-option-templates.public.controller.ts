import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionOptionTemplateDto,
  JobScreeningQuestionOptionTemplateResponseDto,
} from '@/job/job-screening-question-option-templates/dto';
import { JobScreeningQuestionOptionTemplatesService } from '@/job/job-screening-question-option-templates/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing. Templates are read-only here and used to prefill the
// screening questions of a new job.
@Controller('job-screening-question-option-templates')
@ApiTags('Job Screening Question Option Templates Public')
@EmployerAuth()
export class JobScreeningQuestionOptionTemplatesPublicController {
  constructor(
    private readonly jobScreeningQuestionOptionTemplatesService: JobScreeningQuestionOptionTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job screening question option templates based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionOptionTemplateResponseDto,
    'Screening question option templates retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionOptionTemplateDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionOptionTemplateResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionOptionTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Screening question option templates retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionOptionTemplateId')
  @ApiOperation({
    summary: 'Find job screening question option template by id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionTemplateResponseDto,
    'Screening question option template retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionOptionTemplateId')
    jobScreeningQuestionOptionTemplateId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionTemplateResponseDto>> {
    const jobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplatesService.findById(
        jobScreeningQuestionOptionTemplateId,
      );

    return {
      success: true,
      message: 'Screening question option template retrieved',
      data: jobScreeningQuestionOptionTemplate,
    };
  }
}
