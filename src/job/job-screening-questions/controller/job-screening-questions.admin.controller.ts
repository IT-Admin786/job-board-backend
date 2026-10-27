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
  CreateJobScreeningQuestionDto,
  FindJobScreeningQuestionDto,
  JobScreeningQuestionDetailResponseDto,
  JobScreeningQuestionResponseDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-questions')
@ApiTags('Job Screening Questions Admin')
@StaffAuth()
export class JobScreeningQuestionsAdminController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find job screening questions based on filters' })
  @ApiPaginationResponse(
    JobScreeningQuestionResponseDto,
    'Screening questions retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionResponseDto>> {
    const { data, total } =
      await this.jobScreeningQuestionsService.findAll(dto);

    return {
      success: true,
      message: 'Screening questions retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionId')
  @ApiOperation({ summary: 'Find job screening question by id' })
  @ApiSuccessResponse(
    JobScreeningQuestionDetailResponseDto,
    'Screening question retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionDetailResponseDto>> {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionsService.findOneById(
        jobScreeningQuestionId,
      );

    return {
      success: true,
      message: 'Screening question retrieved',
      data: jobScreeningQuestion,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job screening question' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionResponseDto,
    'Screening question created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionsService.create(dto);

    return {
      success: true,
      message: 'Screening question created',
      data: jobScreeningQuestion,
    };
  }

  @Put(':jobScreeningQuestionId')
  @ApiOperation({ summary: 'Update job screening question' })
  @ApiSuccessResponse(
    JobScreeningQuestionResponseDto,
    'Screening question updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
    @Body() dto: UpdateJobScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestion = await this.jobScreeningQuestionsService.update(
      jobScreeningQuestionId,
      dto,
    );

    return {
      success: true,
      message: 'Screening question updated',
      data: jobScreeningQuestion,
    };
  }

  @Delete(':jobScreeningQuestionId')
  @ApiOperation({ summary: 'Delete job screening question' })
  @ApiSuccessResponseNoData('Screening question deleted')
  async remove(
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionsService.delete(jobScreeningQuestionId);

    return {
      success: true,
      message: 'Screening question deleted',
    };
  }

  @Patch(':jobScreeningQuestionId/restore')
  @ApiOperation({ summary: 'Restore job screening question' })
  @ApiSuccessResponseNoData('Screening question restored')
  async restore(
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionsService.restore(jobScreeningQuestionId);

    return {
      success: true,
      message: 'Screening question restored',
    };
  }
}
