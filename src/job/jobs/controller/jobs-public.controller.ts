import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindJobPublicDto,
  FindSimilarJobsDto,
  JobPublicDetailResponseDto,
  JobResponseDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { JobDetail } from '@/job/jobs/types';
import {
  ApiJpegResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  SlugParam,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  OptionalContactAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('jobs')
@ApiTags('Jobs Public')
export class JobsPublicController {
  constructor(public readonly jobService: JobsService) {}

  @Get()
  async findAll(@Query() dto: FindJobPublicDto) {
    return await this.jobService.findAllPublic(dto);
  }
  @Get(':jobId/static-map')
  @ApiOperation({
    summary: 'Get a static map image for the job',
  })
  @Header('Cache-Control', 'private, max-age=86400')
  @ApiJpegResponse({ description: 'A static map image' })
  async getStaticMapImage(@UuidParam('jobId') jobId: string) {
    const { buffer, contentType } =
      await this.jobService.getStaticMapForJob(jobId);

    return new StreamableFile(buffer, { type: contentType });
  }

  @Get(':slug')
  @OptionalContactAuth()
  @ApiOperation({
    summary: 'Find job details based on job slug',
    description:
      'Public. isApplied is true when the logged-in candidate has applied to the job.',
  })
  @ApiSuccessResponse(
    JobPublicDetailResponseDto,
    'Job details found successfully',
  )
  async findBySlug(
    @SlugParam('slug') slug: string,
    @CurrentContact() candidate: ContactEntity | null,
  ): Promise<ApiResponseDto<JobDetail>> {
    const job = await this.jobService.findBySlugPublic(slug, candidate);

    return {
      success: true,
      message: 'Job details found successfully',
      data: job,
    };
  }

  @Get(':slug/similar')
  @ApiOperation({ summary: 'Find similar jobs based on job slug' })
  @ApiPaginationResponse(JobResponseDto, 'Similar jobs found successfully')
  async findSimilarJobs(
    @SlugParam('slug') slug: string,
    @Query() dto: FindSimilarJobsDto,
  ): Promise<ApiPaginationResponseDto<JobResponseDto>> {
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
