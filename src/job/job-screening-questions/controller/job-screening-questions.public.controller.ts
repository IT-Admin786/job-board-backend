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

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreateJobScreeningQuestionDto,
  FindJobScreeningQuestionDto,
  JobScreeningQuestionDetailResponseDto,
  JobScreeningQuestionResponseDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { getEmployerJobOwner } from '@/job/jobs/utils';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

// Employer-facing. Every request is scoped to jobs of the employer's school.
@Controller('job-screening-questions')
@ApiTags('Job Screening Questions Public')
@EmployerAuth()
export class JobScreeningQuestionsPublicController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Find screening questions on the employer's jobs",
  })
  @ApiPaginationResponse(
    JobScreeningQuestionResponseDto,
    'Screening questions retrieved',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindJobScreeningQuestionDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionResponseDto>> {
    const { data, total } = await this.jobScreeningQuestionsService.findAll(
      dto,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening questions retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionId')
  @ApiOperation({ summary: "Find a screening question on the employer's jobs" })
  @ApiSuccessResponse(
    JobScreeningQuestionDetailResponseDto,
    'Screening question retrieved',
  )
  async findOneById(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionDetailResponseDto>> {
    const jobScreeningQuestion =
      await this.jobScreeningQuestionsService.findOneById(
        jobScreeningQuestionId,
        getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening question retrieved',
      data: jobScreeningQuestion,
    };
  }

  @Post()
  @ApiOperation({ summary: "Add a screening question to the employer's job" })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionResponseDto,
    'Screening question created',
  )
  async create(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: CreateJobScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestion = await this.jobScreeningQuestionsService.create(
      dto,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening question created',
      data: jobScreeningQuestion,
    };
  }

  @Put(':jobScreeningQuestionId')
  @ApiOperation({
    summary: "Update a screening question on the employer's job",
  })
  @ApiSuccessResponse(
    JobScreeningQuestionResponseDto,
    'Screening question updated',
  )
  async update(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
    @Body() dto: UpdateJobScreeningQuestionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestion = await this.jobScreeningQuestionsService.update(
      jobScreeningQuestionId,
      dto,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening question updated',
      data: jobScreeningQuestion,
    };
  }

  @Delete(':jobScreeningQuestionId')
  @ApiOperation({
    summary: "Delete a screening question from the employer's job",
  })
  @ApiSuccessResponseNoData('Screening question deleted')
  async remove(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionId') jobScreeningQuestionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionsService.delete(
      jobScreeningQuestionId,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening question deleted',
    };
  }
}
