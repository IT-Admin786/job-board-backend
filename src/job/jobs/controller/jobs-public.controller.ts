import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindJobPublicDto,
  FindSimilarJobsDto,
  JobPublicDetailWithApplicationResponseDto,
  JobResponseDto,
} from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';
import { JobPublicDetail } from '@/job/jobs/types';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  SlugParam,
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

  @Get(':slug')
  @OptionalContactAuth()
  @ApiOperation({ summary: 'Find job details based on job slug' })
  @ApiSuccessResponse(
    JobPublicDetailWithApplicationResponseDto,
    'Job details found successfully',
  )
  async findBySlug(
    @SlugParam('slug') slug: string,
    @CurrentContact() contact: ContactEntity | null,
  ): Promise<ApiResponseDto<JobPublicDetail>> {
    const job = await this.jobService.findBySlugPublic(slug);
    const isApplied = contact
      ? await this.jobService.hasContactApplied(job.jobId, contact.contactId)
      : false;

    return {
      success: true,
      message: 'Job details found successfully',
      data: { ...job, isApplied },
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
