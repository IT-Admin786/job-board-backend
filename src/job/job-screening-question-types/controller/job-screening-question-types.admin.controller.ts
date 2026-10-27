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
  CreateJobScreeningQuestionTypeDto,
  FindJobScreeningQuestionTypeDto,
  JobScreeningQuestionTypeResponseDto,
  UpdateJobScreeningQuestionTypeDto,
} from '@/job/job-screening-question-types/dto';
import { JobScreeningQuestionTypeEntity } from '@/job/job-screening-question-types/entity';
import { JobScreeningQuestionTypesService } from '@/job/job-screening-question-types/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-types')
@ApiTags('Job Screening Question Types Admin')
@StaffAuth()
export class JobScreeningQuestionTypesAdminController {
  constructor(
    private readonly jobScreeningQuestionTypesService: JobScreeningQuestionTypesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-screening-question-types based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-types fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTypeDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionTypeEntity>> {
    const { data, total } =
      await this.jobScreeningQuestionTypesService.findAll(dto);

    return {
      success: true,
      message: 'Job-screening-question-types fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTypeId')
  @ApiOperation({
    summary:
      'Find job-screening-question-type based on job screening question type id',
  })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type found successfully',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.findById(
        jobScreeningQuestionTypeId,
      );

    return {
      success: true,
      message: 'Job-screening-question-type found successfully',
      data: jobScreeningQuestionType,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job-screening-question-type' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type created successfully',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionTypeDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.create(dto);

    return {
      success: true,
      message: 'Job-screening-question-type created successfully',
      data: jobScreeningQuestionType,
    };
  }

  @Put(':jobScreeningQuestionTypeId')
  @ApiOperation({ summary: 'Update job-screening-question-type data' })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type updated successfully',
  )
  async update(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
    @Body() dto: UpdateJobScreeningQuestionTypeDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.update(
        jobScreeningQuestionTypeId,
        dto,
      );

    return {
      success: true,
      message: 'Job-screening-question-type updated successfully',
      data: jobScreeningQuestionType,
    };
  }

  @Patch(':jobScreeningQuestionTypeId/activate')
  @ApiOperation({ summary: 'Activate the job-screening-question-type' })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type activated successfully',
  )
  async activate(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.activate(
        jobScreeningQuestionTypeId,
      );

    return {
      success: true,
      message: 'Job-screening-question-type activated successfully',
      data: jobScreeningQuestionType,
    };
  }

  @Patch(':jobScreeningQuestionTypeId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job-screening-question-type' })
  @ApiSuccessResponse(
    JobScreeningQuestionTypeResponseDto,
    'Job-screening-question-type deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionTypeEntity>> {
    const jobScreeningQuestionType =
      await this.jobScreeningQuestionTypesService.deactivate(
        jobScreeningQuestionTypeId,
      );

    return {
      success: true,
      message: 'Job-screening-question-type deactivated successfully',
      data: jobScreeningQuestionType,
    };
  }

  @Delete(':jobScreeningQuestionTypeId')
  @ApiOperation({ summary: 'Delete job-screening-question-type data' })
  @ApiSuccessResponseNoData('Job-screening-question-type deleted successfully')
  async remove(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTypesService.delete(
      jobScreeningQuestionTypeId,
    );

    return {
      success: true,
      message: 'Job-screening-question-type deleted successfully',
    };
  }

  @Patch(':jobScreeningQuestionTypeId/restore')
  @ApiOperation({ summary: 'Restore job-screening-question-type data' })
  @ApiSuccessResponseNoData('Job-screening-question-type restored successfully')
  async restore(
    @UuidParam('jobScreeningQuestionTypeId') jobScreeningQuestionTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTypesService.restore(
      jobScreeningQuestionTypeId,
    );

    return {
      success: true,
      message: 'Job-screening-question-type restored successfully',
    };
  }
}
