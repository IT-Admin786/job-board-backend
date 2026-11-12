import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobScreeningTemplateIdealAnswerDto,
  JobScreeningTemplateIdealAnswerResponseDto,
} from '@/job/job-screening-template-ideal-answers/dto';
import { JobScreeningTemplateIdealAnswersService } from '@/job/job-screening-template-ideal-answers/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing. Templates are read-only here and used to prefill the
// screening questions of a new job.
@Controller('job-screening-template-ideal-answers')
@ApiTags('Job Screening Template Ideal Answers Public')
@EmployerAuth()
export class JobScreeningTemplateIdealAnswersPublicController {
  constructor(
    private readonly jobScreeningTemplateIdealAnswersService: JobScreeningTemplateIdealAnswersService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job screening template ideal answers based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answers retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningTemplateIdealAnswerDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningTemplateIdealAnswerResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningTemplateIdealAnswersService.findAll(dto);

    return {
      success: true,
      message: 'Template ideal answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningTemplateIdealAnswerId')
  @ApiOperation({
    summary: 'Find job screening template ideal answer by id',
  })
  @ApiSuccessResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answer retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningTemplateIdealAnswerId')
    jobScreeningTemplateIdealAnswerId: string,
  ): Promise<ApiResponseDto<JobScreeningTemplateIdealAnswerResponseDto>> {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswersService.findById(
        jobScreeningTemplateIdealAnswerId,
      );

    return {
      success: true,
      message: 'Template ideal answer retrieved',
      data: jobScreeningTemplateIdealAnswer,
    };
  }
}
