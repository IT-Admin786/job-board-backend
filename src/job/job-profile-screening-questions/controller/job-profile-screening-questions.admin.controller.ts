import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateJobProfileScreeningQuestionDto,
  FindJobProfileScreeningQuestionDto,
  JobProfileScreeningQuestionResponseDto,
  UpdateJobProfileScreeningQuestionDto,
} from '@/job/job-profile-screening-questions/dto';
import { JobProfileScreeningQuestionEntity } from '@/job/job-profile-screening-questions/entity';
import { JobProfileScreeningQuestionsService } from '@/job/job-profile-screening-questions/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-profile-screening-questions')
@ApiTags('Job Profile Screening Questions')
@StaffAuth()
export class JobProfileScreeningQuestionsAdminController {
  constructor(
    private readonly jobProfileScreeningQuestionsService: JobProfileScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job profile screening questions based on filters',
  })
  @ApiPaginationResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening questions fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileScreeningQuestionDto,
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

  @Get(':jobProfileScreeningQuestionId')
  @ApiOperation({
    summary: 'Find job profile screening question by id',
  })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening question found successfully',
  )
  async findOneById(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionEntity>> {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.findOneById(
        jobProfileScreeningQuestionId,
      );

    return {
      success: true,
      message: 'Job profile screening question found successfully',
      data: jobProfileScreeningQuestion,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Add a screening question to a job profile' })
  @ApiCreatedSuccessResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening question created successfully',
  )
  async create(
    @Body() dto: CreateJobProfileScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionEntity>> {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.create(dto);

    return {
      success: true,
      message: 'Job profile screening question created successfully',
      data: jobProfileScreeningQuestion,
    };
  }

  @Put(':jobProfileScreeningQuestionId')
  @ApiOperation({ summary: 'Update job profile screening question data' })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening question updated successfully',
  )
  async update(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
    @Body() dto: UpdateJobProfileScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionEntity>> {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.update(
        jobProfileScreeningQuestionId,
        dto,
      );

    return {
      success: true,
      message: 'Job profile screening question updated successfully',
      data: jobProfileScreeningQuestion,
    };
  }

  @Patch(':jobProfileScreeningQuestionId/activate')
  @ApiOperation({ summary: 'Activate the job profile screening question' })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening question activated successfully',
  )
  async activate(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionEntity>> {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.activate(
        jobProfileScreeningQuestionId,
      );

    return {
      success: true,
      message: 'Job profile screening question activated successfully',
      data: jobProfileScreeningQuestion,
    };
  }

  @Patch(':jobProfileScreeningQuestionId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job profile screening question' })
  @ApiSuccessResponse(
    JobProfileScreeningQuestionResponseDto,
    'Job profile screening question deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
  ): Promise<ApiResponseDto<JobProfileScreeningQuestionEntity>> {
    const jobProfileScreeningQuestion =
      await this.jobProfileScreeningQuestionsService.deactivate(
        jobProfileScreeningQuestionId,
      );

    return {
      success: true,
      message: 'Job profile screening question deactivated successfully',
      data: jobProfileScreeningQuestion,
    };
  }

  @Delete(':jobProfileScreeningQuestionId')
  @ApiOperation({ summary: 'Delete job profile screening question' })
  @ApiSuccessResponseNoData(
    'Job profile screening question deleted successfully',
  )
  async remove(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfileScreeningQuestionsService.remove(
      jobProfileScreeningQuestionId,
    );

    return {
      success: true,
      message: 'Job profile screening question deleted successfully',
    };
  }

  @Patch(':jobProfileScreeningQuestionId/restore')
  @ApiOperation({ summary: 'Restore job profile screening question' })
  @ApiSuccessResponseNoData(
    'Job profile screening question restored successfully',
  )
  async restore(
    @UuidParam('jobProfileScreeningQuestionId')
    jobProfileScreeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfileScreeningQuestionsService.restore(
      jobProfileScreeningQuestionId,
    );

    return {
      success: true,
      message: 'Job profile screening question restored successfully',
    };
  }
}
