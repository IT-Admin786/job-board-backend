import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobProfilePublicDto,
  JobProfileResponseDto,
} from '@/job/job-profiles/dto';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfilesService } from '@/job/job-profiles/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-profiles')
@ApiTags('Job Profiles Public')
@EmployerAuth()
export class JobProfilesPublicController {
  constructor(private readonly jobProfilesService: JobProfilesService) {}

  @Get()
  @ApiOperation({ summary: 'Find active job profiles based on filters' })
  @ApiPaginationResponse(
    JobProfileResponseDto,
    'Job profiles fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfilePublicDto,
  ): Promise<ApiPaginationResponseDto<JobProfileEntity>> {
    const { data, total } = await this.jobProfilesService.findAll(dto);

    return {
      success: true,
      message: 'Job profiles fetched successfully',
      data,
      total,
    };
  }
}
