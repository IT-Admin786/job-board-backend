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
  CreateJobScreeningQuestionTypeOptionDto,
  FindJobScreeningQuestionTypeOptionDto,
  JobScreeningQuestionTypeOptionResponseDto,
  UpdateJobScreeningQuestionTypeOptionDto,
} from '@/job/job-screening-question-type-options/dto';
import { JobScreeningQuestionTypeOptionsService } from '@/job/job-screening-question-type-options/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-type-options')
@ApiTags('Job Screening Question Type Options Admin')
@StaffAuth()
export class JobScreeningQuestionTypeOptionsAdminController {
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
    @Query() dto: FindJobScreeningQuestionTypeOptionDto,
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

  @Post()
  @ApiOperation({ summary: 'Create new job-screening-question-type-option' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type option created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionTypeOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeOptionResponseDto>> {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionsService.create(dto);

    return {
      success: true,
      message: 'Screening question type option created',
      data: jobScreeningQuestionTypeOption,
    };
  }

  @Put(':jobScreeningQuestionTypeOptionId')
  @ApiOperation({ summary: 'Update job-screening-question-type-option data' })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type option updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
    @Body() dto: UpdateJobScreeningQuestionTypeOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeOptionResponseDto>> {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionsService.update(
        jobScreeningQuestionTypeOptionId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question type option updated',
      data: jobScreeningQuestionTypeOption,
    };
  }

  @Patch(':jobScreeningQuestionTypeOptionId/activate')
  @ApiOperation({ summary: 'Activate the job-screening-question-type-option' })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type option activated',
  )
  async activate(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeOptionResponseDto>> {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionsService.activate(
        jobScreeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option activated',
      data: jobScreeningQuestionTypeOption,
    };
  }

  @Patch(':jobScreeningQuestionTypeOptionId/deactivate')
  @ApiOperation({
    summary: 'Deactivate the job-screening-question-type-option',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeOptionResponseDto,
    'Screening question type option deactivated',
  )
  async deactivate(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeOptionResponseDto>> {
    const jobScreeningQuestionTypeOption =
      await this.jobScreeningQuestionTypeOptionsService.deactivate(
        jobScreeningQuestionTypeOptionId,
      );

    return {
      success: true,
      message: 'Screening question type option deactivated',
      data: jobScreeningQuestionTypeOption,
    };
  }

  @Delete(':jobScreeningQuestionTypeOptionId')
  @ApiOperation({ summary: 'Delete job-screening-question-type-option data' })
  @ApiSuccessResponseNoData('Screening question type option deleted')
  async remove(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTypeOptionsService.delete(
      jobScreeningQuestionTypeOptionId,
    );

    return {
      success: true,
      message: 'Screening question type option deleted',
    };
  }

  @Patch(':jobScreeningQuestionTypeOptionId/restore')
  @ApiOperation({ summary: 'Restore job-screening-question-type-option data' })
  @ApiSuccessResponseNoData('Screening question type option restored')
  async restore(
    @UuidParam('jobScreeningQuestionTypeOptionId')
    jobScreeningQuestionTypeOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTypeOptionsService.restore(
      jobScreeningQuestionTypeOptionId,
    );

    return {
      success: true,
      message: 'Screening question type option restored',
    };
  }
}
