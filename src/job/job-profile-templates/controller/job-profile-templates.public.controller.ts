import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobProfileTemplatePublicDto,
  JobProfileTemplateResponseDto,
} from '@/job/job-profile-templates/dto';
import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplatesService } from '@/job/job-profile-templates/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-profile-templates')
@ApiTags('Job Profile Templates Public')
@EmployerAuth()
export class JobProfileTemplatesPublicController {
  constructor(
    private readonly jobProfileTemplatesService: JobProfileTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find active job profile templates based on filters',
  })
  @ApiPaginationResponse(
    JobProfileTemplateResponseDto,
    'Job profile templates fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileTemplatePublicDto,
  ): Promise<ApiPaginationResponseDto<JobProfileTemplateEntity>> {
    const { data, total } = await this.jobProfileTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Job profile templates fetched successfully',
      data,
      total,
    };
  }
}
