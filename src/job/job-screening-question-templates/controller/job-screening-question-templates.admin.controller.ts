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
  CreateJobScreeningQuestionTemplateDto,
  FindJobScreeningQuestionTemplateDto,
  JobScreeningQuestionTemplateDetailResponseDto,
  JobScreeningQuestionTemplateListResponseDto,
  JobScreeningQuestionTemplateResponseDto,
  UpdateJobScreeningQuestionTemplateDto,
} from '@/job/job-screening-question-templates/dto';
import { JobScreeningQuestionTemplatesService } from '@/job/job-screening-question-templates/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-templates')
@ApiTags('Job Screening Question Templates Admin')
@StaffAuth()
export class JobScreeningQuestionTemplatesAdminController {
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

  @Post()
  @ApiOperation({ summary: 'Create new job screening question template' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionTemplateResponseDto,
    'Screening question template created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionTemplateDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateResponseDto>> {
    const jobScreeningQuestionTemplate =
      await this.jobScreeningQuestionTemplatesService.create(dto);

    return {
      success: true,
      message: 'Screening question template created',
      data: jobScreeningQuestionTemplate,
    };
  }

  @Put(':jobScreeningQuestionTemplateId')
  @ApiOperation({ summary: 'Update job screening question template' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateResponseDto,
    'Screening question template updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionTemplateId')
    jobScreeningQuestionTemplateId: string,
    @Body() dto: UpdateJobScreeningQuestionTemplateDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTemplateResponseDto>> {
    const jobScreeningQuestionTemplate =
      await this.jobScreeningQuestionTemplatesService.update(
        jobScreeningQuestionTemplateId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question template updated',
      data: jobScreeningQuestionTemplate,
    };
  }

  @Delete(':jobScreeningQuestionTemplateId')
  @ApiOperation({ summary: 'Delete job screening question template' })
  @ApiSuccessResponseNoData('Screening question template deleted')
  async remove(
    @UuidParam('jobScreeningQuestionTemplateId')
    jobScreeningQuestionTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplatesService.delete(
      jobScreeningQuestionTemplateId,
    );

    return {
      success: true,
      message: 'Screening question template deleted',
    };
  }

  @Patch(':jobScreeningQuestionTemplateId/restore')
  @ApiOperation({ summary: 'Restore job screening question template' })
  @ApiSuccessResponseNoData('Screening question template restored')
  async restore(
    @UuidParam('jobScreeningQuestionTemplateId')
    jobScreeningQuestionTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplatesService.restore(
      jobScreeningQuestionTemplateId,
    );

    return {
      success: true,
      message: 'Screening question template restored',
    };
  }
}
