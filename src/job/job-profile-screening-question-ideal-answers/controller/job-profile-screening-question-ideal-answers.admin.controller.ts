import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobProfileScreeningQuestionIdealAnswerDto,
  FindJobProfileScreeningQuestionIdealAnswerDto,
  JobProfileScreeningQuestionIdealAnswerResponseDto,
  UpdateJobProfileScreeningQuestionIdealAnswerDto,
} from '@/job/job-profile-screening-question-ideal-answers/dto';
import { JobProfileScreeningQuestionIdealAnswerEntity } from '@/job/job-profile-screening-question-ideal-answers/entity';
import { JobProfileScreeningQuestionIdealAnswersService } from '@/job/job-profile-screening-question-ideal-answers/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-profile-screening-question-ideal-answers')
@ApiTags('Job Profile Screening Question Ideal Answers')
@StaffAuth()
export class JobProfileScreeningQuestionIdealAnswersAdminController {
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

  @Get(':jobProfileScreeningQuestionIdealAnswerId')
  @ApiOperation({ summary: 'Find ideal answer by id' })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionIdealAnswerResponseDto,
    'Ideal answer found successfully',
  )
  async findOneById(
    @UuidParam('jobProfileScreeningQuestionIdealAnswerId')
    jobProfileScreeningQuestionIdealAnswerId: string,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionIdealAnswerEntity>> {
    const idealAnswer = await this.idealAnswersService.findOneById(
      jobProfileScreeningQuestionIdealAnswerId,
    );

    return {
      success: true,
      message: 'Ideal answer found successfully',
      data: idealAnswer,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Add an ideal answer to a job profile screening question',
  })
  @ApiCreatedSuccessResponse(
    JobProfileScreeningQuestionIdealAnswerResponseDto,
    'Ideal answer created successfully',
  )
  async create(
    @Body() dto: CreateJobProfileScreeningQuestionIdealAnswerDto,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionIdealAnswerEntity>> {
    const idealAnswer = await this.idealAnswersService.create(dto);

    return {
      success: true,
      message: 'Ideal answer created successfully',
      data: idealAnswer,
    };
  }

  @Put(':jobProfileScreeningQuestionIdealAnswerId')
  @ApiOperation({ summary: 'Update ideal answer data' })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionIdealAnswerResponseDto,
    'Ideal answer updated successfully',
  )
  async update(
    @UuidParam('jobProfileScreeningQuestionIdealAnswerId')
    jobProfileScreeningQuestionIdealAnswerId: string,
    @Body() dto: UpdateJobProfileScreeningQuestionIdealAnswerDto,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionIdealAnswerEntity>> {
    const idealAnswer = await this.idealAnswersService.update(
      jobProfileScreeningQuestionIdealAnswerId,
      dto,
    );

    return {
      success: true,
      message: 'Ideal answer updated successfully',
      data: idealAnswer,
    };
  }

  @Delete(':jobProfileScreeningQuestionIdealAnswerId')
  @ApiOperation({ summary: 'Permanently delete ideal answer' })
  @ApiSuccessResponseNoData('Ideal answer deleted successfully')
  async remove(
    @UuidParam('jobProfileScreeningQuestionIdealAnswerId')
    jobProfileScreeningQuestionIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.idealAnswersService.remove(
      jobProfileScreeningQuestionIdealAnswerId,
    );

    return {
      success: true,
      message: 'Ideal answer deleted successfully',
    };
  }
}
