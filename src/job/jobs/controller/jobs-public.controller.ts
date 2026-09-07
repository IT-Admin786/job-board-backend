import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { FindJobPublicDto, JobPublicDetailResponseDto } from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobsService } from '@/job/jobs/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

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
    @Param('slug') slug: string,
  ): Promise<ApiResponseDto<JobEntity>> {
    const job = await this.jobService.findBySlugPublic(slug);

    return {
      success: true,
      message: 'Job details found successfully',
      data: job,
    };
  }
}
