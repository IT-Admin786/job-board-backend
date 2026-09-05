import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobCategoryPublicDto,
  JobCategoryResponseDto,
} from '@/job/job-categories/dto';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoriesService } from '@/job/job-categories/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('job-categories')
@ApiTags('Job Categories Public (Completed)')
export class JobCategoriesPublicController {
  constructor(private readonly jobCategoriesService: JobCategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find job-categories based on filters',
  })
  @ApiPaginationResponse(
    JobCategoryResponseDto,
    'Job-categories fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobCategoryPublicDto,
  ): Promise<ApiPaginationResponseDto<JobCategoryEntity>> {
    const { data, total } = await this.jobCategoriesService.findAll(dto);

    return {
      success: true,
      message: 'Job-categories fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobCategoryId')
  @ApiOperation({
    summary: 'Find job-category based on job category id',
  })
  @ApiSuccessResponse(JobCategoryResponseDto, 'Job-category found successfully')
  async findById(
    @UuidParam('jobCategoryId') jobCategoryId: string,
  ): Promise<ApiResponseDto<JobCategoryEntity>> {
    const jobCategory = await this.jobCategoriesService.findById(jobCategoryId);

    return {
      success: true,
      message: 'Job-category found successfully',
      data: jobCategory,
    };
  }
}
