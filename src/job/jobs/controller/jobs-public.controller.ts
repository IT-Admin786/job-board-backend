import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobPublicDto,
  FindSimilarJobsDto,
  JobPublicDetailResponseDto,
  JobResponseOmitDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { JobDetail } from '@/job/jobs/types';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  SlugParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('jobs')
@ApiTags('Jobs Public')
export class JobsPublicController {
  constructor(public readonly jobService: JobsService) {}

  @Get()
  async findAll(@Query() dto: FindJobPublicDto) {
    return await this.jobService.findAllPublic(dto);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Find job details based on job slug' })
  @ApiSuccessResponse(
    JobPublicDetailResponseDto,
    'Job details found successfully',
  )
  async findBySlug(
    @SlugParam('slug') slug: string,
  ): Promise<ApiResponseDto<JobDetail>> {
    const job = await this.jobService.findBySlugPublic(slug);

    return {
      success: true,
      message: 'Job details found successfully',
      data: job,
    };
  }

  @Get(':slug/similar')
  @ApiOperation({ summary: 'Find similar jobs based on job slug' })
  @ApiPaginationResponse(JobResponseOmitDto, 'Similar jobs found successfully')
  async findSimilarJobs(
    @SlugParam('slug') slug: string,
    @Query() dto: FindSimilarJobsDto,
  ): Promise<ApiPaginationResponseDto<JobResponseOmitDto>> {
    const job = await this.jobService.findBySlugPublic(slug);
    const { data, total } = await this.jobService.findSimilarJobs(job, dto);

    return {
      success: true,
      message: 'Similar jobs found successfully',
      data,
      total,
    };
  }
}
