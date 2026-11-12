import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionTemplateDto,
  JobScreeningQuestionTemplateDetailResponseDto,
  JobScreeningQuestionTemplateListResponseDto,
} from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing. Templates are read-only here and used to prefill the
// screening questions of a new job.
@Controller('job-screening-question-templates')
@ApiTags('Job Screening Question Templates Public')
@EmployerAuth()
export class JobScreeningQuestionTemplatesPublicController {
  constructor(
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job screening question templates based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTemplateListResponseDto,
    'Screening question templates retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTemplateDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTemplateListResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Screening question templates retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTemplateId')
  @ApiOperation({ summary: 'Find job screening question template by id' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateDetailResponseDto,
    'Screening question template retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTemplateId')
    jobScreeningQuestionTemplateId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateDetailResponseDto>> {
    const jobScreeningQuestionTemplate =
      await this.jobScreeningQuestionTemplatesService.findById(
        jobScreeningQuestionTemplateId,
      );

    return {
      success: true,
      message: 'Screening question template retrieved',
      data: jobScreeningQuestionTemplate,
    };
  }
}
