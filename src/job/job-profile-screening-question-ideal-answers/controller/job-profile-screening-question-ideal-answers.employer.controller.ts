import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindJobProfileScreeningQuestionIdealAnswerDto,
  JobProfileScreeningQuestionIdealAnswerResponseDto,
} from '@/job/job-profile-screening-question-ideal-answers/dto';
import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { JobProfileScreeningQuestionIdealAnswersService } from '@/job/job-profile-screening-question-ideal-answers/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-profile-screening-question-ideal-answers')
@ApiTags('Job Profile Screening Question Ideal Answers Employer')
@EmployerAuth()
export class JobProfileScreeningQuestionIdealAnswersEmployerController {
  constructor(
    private readonly idealAnswersService: JobProfileScreeningQuestionIdealAnswersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find ideal answers based on filters' })
  @ApiPaginationResponse(
    JobProfileScreeningQuestionIdealAnswerResponseDto,
    'Ideal answers fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileScreeningQuestionIdealAnswerDto,
  ): Promise<
    ApiPaginationResponseDto<JobProfileScreeningQuestionIdealAnswerEntity>
  > {
    const { data, total } = await this.idealAnswersService.findAll(dto);

    return {
      success: true,
      message: 'Ideal answers fetched successfully',
      data,
      total,
    };
  }
}
