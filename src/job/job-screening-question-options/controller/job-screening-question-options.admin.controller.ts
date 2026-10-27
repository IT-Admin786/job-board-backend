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
  CreateJobScreeningQuestionOptionDto,
  FindJobScreeningQuestionOptionDto,
  JobScreeningQuestionOptionResponseDto,
  UpdateJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionEntity } from '@/job/job-screening-question-options/entity';
import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-options')
@ApiTags('Job Screening Question Options Admin')
@StaffAuth()
export class JobScreeningQuestionOptionsAdminController {
  constructor(
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-screening-question-options based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-options fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionOptionDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionOptionEntity>> {
    const { data, total } =
      await this.jobScreeningQuestionOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Job-screening-question-options fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionOptionId')
  @ApiOperation({
    summary:
      'Find job-screening-question-option based on job screening question option id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-option found successfully',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.findById(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Job-screening-question-option found successfully',
      data: jobScreeningQuestionOption,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job-screening-question-option' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-option created successfully',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.create(dto);

    return {
      success: true,
      message: 'Job-screening-question-option created successfully',
      data: jobScreeningQuestionOption,
    };
  }

  @Put(':jobScreeningQuestionOptionId')
  @ApiOperation({ summary: 'Update job-screening-question-option data' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-option updated successfully',
  )
  async update(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
    @Body() dto: UpdateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.update(
        jobScreeningQuestionOptionId,
        dto,
      );

    return {
      success: true,
      message: 'Job-screening-question-option updated successfully',
      data: jobScreeningQuestionOption,
    };
  }

  @Patch(':jobScreeningQuestionOptionId/activate')
  @ApiOperation({ summary: 'Activate the job-screening-question-option' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-option activated successfully',
  )
  async activate(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.activate(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Job-screening-question-option activated successfully',
      data: jobScreeningQuestionOption,
    };
  }

  @Patch(':jobScreeningQuestionOptionId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job-screening-question-option' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Job-screening-question-option deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionEntity>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.deactivate(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Job-screening-question-option deactivated successfully',
      data: jobScreeningQuestionOption,
    };
  }

  @Delete(':jobScreeningQuestionOptionId')
  @ApiOperation({ summary: 'Delete job-screening-question-option data' })
  @ApiSuccessResponseNoData(
    'Job-screening-question-option deleted successfully',
  )
  async remove(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionsService.delete(
      jobScreeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Job-screening-question-option deleted successfully',
    };
  }

  @Patch(':jobScreeningQuestionOptionId/restore')
  @ApiOperation({ summary: 'Restore job-screening-question-option data' })
  @ApiSuccessResponseNoData(
    'Job-screening-question-option restored successfully',
  )
  async restore(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionsService.restore(
      jobScreeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Job-screening-question-option restored successfully',
    };
  }
}
