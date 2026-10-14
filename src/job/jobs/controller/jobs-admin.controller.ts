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
  CreateJobDto,
  FindJobConflictDto,
  FindJobDto,
  JobConflictResponseDto,
  JobResponseDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobsService } from '@/job/jobs/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('admin/jobs')
@ApiTags('Jobs (Completed)')
export class JobsAdminController {
  constructor(private readonly jobsService: JobsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find jobs based on filters',
  })
  @ApiPaginationResponse(JobResponseDto, 'Jobs fetched successfully')
  async findAll(
    @Query() dto: FindJobDto,
  ): Promise<ApiPaginationResponseDto<JobEntity>> {
    const { data, total } = await this.jobsService.findAll(dto);

    return {
      success: true,
      message: 'Jobs fetched successfully',
      data,
      total,
    };
  }

  @Get('conflict')
  @ApiOperation({ summary: 'Find conflicting job' })
  @ApiSuccessResponse(JobConflictResponseDto, 'Conflict found for the job')
  async findConflict(
    @Query() dto: FindJobConflictDto,
  ): Promise<ApiResponseDto<JobConflictResponseDto>> {
    const data = await this.jobsService.findConflictingSlug(dto);

    return {
      success: Boolean(data?.foundJob),
      message: data?.foundJob
        ? 'Conflict found for the job'
        : 'No conflict found',
      data,
    };
  }

  @Get(':jobId')
  @ApiOperation({ summary: 'Find job based on job id' })
  @ApiSuccessResponse(JobResponseDto, 'Job found successfully')
  async findById(
    @UuidParam('jobId') jobId: string,
  ): Promise<ApiResponseDto<JobEntity>> {
    const job = await this.jobsService.findById(jobId);

    return {
      success: true,
      message: 'Job found successfully',
      data: job,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job' })
  @ApiCreatedSuccessResponse(JobResponseDto, 'Job created successfully')
  async create(@Body() dto: CreateJobDto): Promise<ApiResponseDto<JobEntity>> {
    const job = await this.jobsService.create(dto);

    return {
      success: true,
      message: 'Job created successfully',
      data: job,
    };
  }

  @Put(':jobId')
  @ApiOperation({ summary: 'Update job data' })
  @ApiSuccessResponse(JobResponseDto, 'Job updated successfully')
  async update(
    @UuidParam('jobId') jobId: string,
    @Body() dto: UpdateJobDto,
  ): Promise<ApiResponseDto<JobEntity>> {
    const job = await this.jobsService.update(jobId, dto);

    return {
      success: true,
      message: 'Job updated successfully',
      data: job,
    };
  }

  @Delete(':jobId')
  @ApiOperation({ summary: 'Delete job data' })
  @ApiSuccessResponseNoData('Job deleted successfully')
  async delete(@UuidParam('jobId') jobId: string): Promise<ApiResponseDto> {
    await this.jobsService.delete(jobId);

    return {
      success: true,
      message: 'Job deleted successfully',
    };
  }

  @Patch(':jobId/restore')
  @ApiOperation({ summary: 'Restore job data' })
  @ApiSuccessResponseNoData('Job restored successfully')
  async restore(@UuidParam('jobId') jobId: string): Promise<ApiResponseDto> {
    await this.jobsService.restore(jobId);

    return {
      success: true,
      message: 'Job restored successfully',
    };
  }
}
