import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobScreeningQuestionOptionTemplateDto,
  FindJobScreeningQuestionOptionTemplateDto,
  JobScreeningQuestionOptionTemplateResponseDto,
  UpdateJobScreeningQuestionOptionTemplateDto,
} from '@/job/job-screening-question-option-templates/dto';
import { JobScreeningQuestionOptionTemplatesService } from '@/job/job-screening-question-option-templates/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-option-templates')
@ApiTags('Job Screening Question Option Templates Admin')
@StaffAuth()
export class JobScreeningQuestionOptionTemplatesAdminController {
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

  @Post()
  @ApiOperation({
    summary: 'Create new job screening question option template',
  })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionOptionTemplateResponseDto,
    'Screening question option template created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionOptionTemplateDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionTemplateResponseDto>> {
    const jobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplatesService.create(dto);

    return {
      success: true,
      message: 'Screening question option template created',
      data: jobScreeningQuestionOptionTemplate,
    };
  }

  @Put(':jobScreeningQuestionOptionTemplateId')
  @ApiOperation({ summary: 'Update job screening question option template' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionTemplateResponseDto,
    'Screening question option template updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionOptionTemplateId')
    jobScreeningQuestionOptionTemplateId: string,
    @Body() dto: UpdateJobScreeningQuestionOptionTemplateDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionTemplateResponseDto>> {
    const jobScreeningQuestionOptionTemplate =
      await this.jobScreeningQuestionOptionTemplatesService.update(
        jobScreeningQuestionOptionTemplateId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question option template updated',
      data: jobScreeningQuestionOptionTemplate,
    };
  }

  @Delete(':jobScreeningQuestionOptionTemplateId')
  @ApiOperation({ summary: 'Delete job screening question option template' })
  @ApiSuccessResponseNoData('Screening question option template deleted')
  async remove(
    @UuidParam('jobScreeningQuestionOptionTemplateId')
    jobScreeningQuestionOptionTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionTemplatesService.delete(
      jobScreeningQuestionOptionTemplateId,
    );

    return {
      success: true,
      message: 'Screening question option template deleted',
    };
  }

  @Patch(':jobScreeningQuestionOptionTemplateId/restore')
  @ApiOperation({ summary: 'Restore job screening question option template' })
  @ApiSuccessResponseNoData('Screening question option template restored')
  async restore(
    @UuidParam('jobScreeningQuestionOptionTemplateId')
    jobScreeningQuestionOptionTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionTemplatesService.restore(
      jobScreeningQuestionOptionTemplateId,
    );

    return {
      success: true,
      message: 'Screening question option template restored',
    };
  }
}
