import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningQuestionTemplateGroupDto,
  JobScreeningQuestionTemplateGroupDetailResponseDto,
} from '@/job/job-screening-question-template-groups/dto';
import { JobScreeningQuestionTemplateGroupsService } from '@/job/job-screening-question-template-groups/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing and read-only. The employer picks templates from a group
// to prefill the screening questions of a new job.
@Controller('job-screening-question-template-groups')
@ApiTags('Job Screening Question Template Groups Public')
@EmployerAuth()
export class JobScreeningQuestionTemplateGroupsPublicController {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupsService: JobScreeningQuestionTemplateGroupsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening question template groups based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template groups retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTemplateGroupDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTemplateGroupsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question template groups retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTemplateGroupId')
  @ApiOperation({ summary: 'Find screening question template group by id' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template group retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTemplateGroupId')
    jobScreeningQuestionTemplateGroupId: string,
  ): Promise<
    ApiResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupsService.findById(
        jobScreeningQuestionTemplateGroupId,
      );

    return {
      success: true,
      message: 'Screening question template group retrieved',
      data: jobScreeningQuestionTemplateGroup,
    };
  }
}
