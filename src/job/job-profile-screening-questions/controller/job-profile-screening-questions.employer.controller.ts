import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobProfileScreeningQuestionPublicDto,
  JobProfileScreeningQuestionResponseDto,
} from '@/job/job-profile-screening-questions/dto';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileScreeningQuestionsService } from '@/job/job-profile-screening-questions/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-profile-screening-questions')
@ApiTags('Job Profile Screening Questions Public')
@EmployerAuth()
export class JobProfileScreeningQuestionsPublicController {
  constructor(
    private readonly jobProfileScreeningQuestionsService: JobProfileScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find active job profile screening questions based on filters',
  })
  @ApiPaginationResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening questions fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileScreeningQuestionPublicDto,
  ): Promise<ApiPaginationResponseDto<JobProfileScreeningQuestionEntity>> {
    const { data, total } =
      await this.jobProfileScreeningQuestionsService.findAll(dto);

    return {
      success: true,
      message: 'Job profile screening questions fetched successfully',
      data,
      total,
    };
  }
}
