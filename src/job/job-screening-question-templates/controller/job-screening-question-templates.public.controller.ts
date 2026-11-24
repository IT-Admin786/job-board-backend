import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindEmployerJobScreeningQuestionTemplateDto,
  JobScreeningQuestionTemplateDetailResponseDto,
  JobScreeningQuestionTemplateEmployerListResponseDto,
} from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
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

// Employer-facing. Templates are read-only here and used to prefill the
// screening questions of a new job.
@Controller('job-screening-question-templates')
@ApiTags('Job Screening Question Templates Public')
@EmployerAuth()
export class JobScreeningQuestionTemplatesPublicController {
  constructor(
    private readonly jobScreeningQuestionTemplatesService: JobScreeningQuestionTemplatesService,
    private readonly jobsService: JobsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job screening question templates based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTemplateEmployerListResponseDto,
    'Screening question templates retrieved',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindEmployerJobScreeningQuestionTemplateDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTemplateEmployerListResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTemplatesService.findAllForEmployer(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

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
