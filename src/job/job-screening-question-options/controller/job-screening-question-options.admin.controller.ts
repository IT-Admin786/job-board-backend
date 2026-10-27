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
    'Screening question options retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionOptionDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const { data, total } =
      await this.jobScreeningQuestionOptionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question options retrieved',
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
    'Screening question option retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.findById(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Screening question option retrieved',
      data: jobScreeningQuestionOption,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job-screening-question-option' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.create(dto);

    return {
      success: true,
      message: 'Screening question option created',
      data: jobScreeningQuestionOption,
    };
  }

  @Put(':jobScreeningQuestionOptionId')
  @ApiOperation({ summary: 'Update job-screening-question-option data' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
    @Body() dto: UpdateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.update(
        jobScreeningQuestionOptionId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question option updated',
      data: jobScreeningQuestionOption,
    };
  }

  @Patch(':jobScreeningQuestionOptionId/activate')
  @ApiOperation({ summary: 'Activate the job-screening-question-option' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option activated',
  )
  async activate(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.activate(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Screening question option activated',
      data: jobScreeningQuestionOption,
    };
  }

  @Patch(':jobScreeningQuestionOptionId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job-screening-question-option' })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option deactivated',
  )
  async deactivate(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.deactivate(
        jobScreeningQuestionOptionId,
      );

    return {
      success: true,
      message: 'Screening question option deactivated',
      data: jobScreeningQuestionOption,
    };
  }

  @Delete(':jobScreeningQuestionOptionId')
  @ApiOperation({ summary: 'Delete job-screening-question-option data' })
  @ApiSuccessResponseNoData('Screening question option deleted')
  async remove(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionsService.delete(
      jobScreeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Screening question option deleted',
    };
  }

  @Patch(':jobScreeningQuestionOptionId/restore')
  @ApiOperation({ summary: 'Restore job-screening-question-option data' })
  @ApiSuccessResponseNoData('Screening question option restored')
  async restore(
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionsService.restore(
      jobScreeningQuestionOptionId,
    );

    return {
      success: true,
      message: 'Screening question option restored',
    };
  }
}
