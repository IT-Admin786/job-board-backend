import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobBenefitTemplatePublicDto,
  JobBenefitTemplateResponseDto,
} from '@/job/job-benefit-templates/dto';
import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobBenefitTemplatesService } from '@/job/job-benefit-templates/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-benefit-templates')
@ApiTags('Job Benefit Templates Public')
@EmployerAuth()
export class JobBenefitTemplatesPublicController {
  constructor(
    private readonly jobBenefitTemplatesService: JobBenefitTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find active job benefit templates based on filters',
  })
  @ApiPaginationResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit templates fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobBenefitTemplatePublicDto,
  ): Promise<ApiPaginationResponseDto<JobBenefitTemplateEntity>> {
    const { data, total } = await this.jobBenefitTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Job benefit templates fetched successfully',
      data,
      total,
    };
  }
}
