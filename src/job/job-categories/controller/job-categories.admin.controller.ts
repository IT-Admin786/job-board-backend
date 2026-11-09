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
  CreateJobCategoryDto,
  FindJobCategoryDto,
  JobCategoryResponseDto,
  UpdateJobCategoryDto,
} from '@/job/job-categories/dto';
import { JobCategoryEntity } from '@/job/job-categories/entity';
import { JobCategoriesService } from '@/job/job-categories/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-categories')
@ApiTags('Job Categories Admin (Completed)')
@StaffAuth()
export class JobCategoriesAdminController {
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
    @Query() dto: FindJobCategoryDto,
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

  @Post()
  @ApiOperation({ summary: 'Create new job-category' })
  @ApiCreatedSuccessResponse(
    JobCategoryResponseDto,
    'Job-category created successfully',
  )
  async create(
    @Body() dto: CreateJobCategoryDto,
  ): Promise<ApiResponseDto<JobCategoryEntity>> {
    const jobCategory = await this.jobCategoriesService.create(dto);

    return {
      success: true,
      message: 'Job-category created successfully',
      data: jobCategory,
    };
  }

  @Put(':jobCategoryId')
  @ApiOperation({ summary: 'Update job-category data' })
  @ApiSuccessResponse(
    JobCategoryResponseDto,
    'Job-category updated successfully',
  )
  async update(
    @UuidParam('jobCategoryId') jobCategoryId: string,
    @Body() dto: UpdateJobCategoryDto,
  ): Promise<ApiResponseDto<JobCategoryEntity>> {
    const jobCategory = await this.jobCategoriesService.update(
      jobCategoryId,
      dto,
    );

    return {
      success: true,
      message: 'Job-category updated successfully',
      data: jobCategory,
    };
  }

  @Patch(':jobCategoryId/activate')
  @ApiOperation({ summary: 'Activate the job-category' })
  @ApiSuccessResponse(
    JobCategoryResponseDto,
    'Job-category activated successfully',
  )
  async activate(
    @UuidParam('jobCategoryId') jobCategoryId: string,
  ): Promise<ApiResponseDto<JobCategoryEntity>> {
    const jobCategory = await this.jobCategoriesService.activate(jobCategoryId);

    return {
      success: true,
      message: 'Job-category activated successfully',
      data: jobCategory,
    };
  }

  @Patch(':jobCategoryId/deactivate')
  @ApiOperation({ summary: 'Deactivate the jobCategory' })
  @ApiSuccessResponse(
    JobCategoryResponseDto,
    'Job-category deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobCategoryId') jobCategoryId: string,
  ): Promise<ApiResponseDto<JobCategoryEntity>> {
    const jobCategory =
      await this.jobCategoriesService.deactivate(jobCategoryId);

    return {
      success: true,
      message: 'Job-category deactivated successfully',
      data: jobCategory,
    };
  }

  @Delete(':jobCategoryId')
  @ApiOperation({ summary: 'Delete job-category data' })
  @ApiSuccessResponseNoData('Job-category deleted successfully')
  async delete(
    @UuidParam('jobCategoryId') jobCategoryId: string,
  ): Promise<ApiResponseDto> {
    await this.jobCategoriesService.delete(jobCategoryId);

    return {
      success: true,
      message: 'Job-category deleted successfully',
    };
  }

  @Patch(':jobCategoryId/restore')
  @ApiOperation({ summary: 'Restore job-category data' })
  @ApiSuccessResponseNoData('Job-category restored successfully')
  async restore(
    @UuidParam('jobCategoryId') jobCategoryId: string,
  ): Promise<ApiResponseDto> {
    await this.jobCategoriesService.restore(jobCategoryId);

    return {
      success: true,
      message: 'Job-category restored successfully',
    };
  }
}
