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
  CreateManyJobScreeningQuestionsDto,
  DeleteManyJobScreeningQuestionsDto,
  FindJobScreeningQuestionDto,
  JobScreeningQuestionDetailResponseDto,
  JobScreeningQuestionResponseDto,
  ReplaceJobProfileScreeningQuestionsDto,
  UpdateJobScreeningQuestionDto,
} from '@/job/job-screening-questions/dto';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobsService } from '@/job/jobs/service';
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
@ApiTags('Job Screening Questions Employer')
@EmployerAuth()
export class JobScreeningQuestionsEmployerController {
  constructor(
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
    private readonly jobsService: JobsService,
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
      await this.jobsService.getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening questions retrieved',
      data,
      total,
    };
  }

  // Declared before the :jobScreeningQuestionId routes so "bulk" isn't
  // matched as an id.
  @Post('bulk')
  @ApiOperation({
    summary: "Add screening questions to the employer's job in bulk",
  })
  @ApiPaginationResponse(
    JobScreeningQuestionResponseDto,
    'Screening questions created',
  )
  async createMany(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: CreateManyJobScreeningQuestionsDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestions =
      await this.jobScreeningQuestionsService.createMany(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening questions created',
      data: jobScreeningQuestions,
      total: jobScreeningQuestions.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({
    summary: "Delete screening questions from the employer's jobs in bulk",
  })
  @ApiSuccessResponseNoData('Screening questions deleted')
  async deleteMany(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: DeleteManyJobScreeningQuestionsDto,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionsService.deleteMany(
      dto,
      await this.jobsService.getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening questions deleted',
    };
  }

  @Put('job-profile')
  @ApiOperation({
    summary:
      "Replace the suggested screening questions on the employer's job with a job profile's questions",
  })
  @ApiPaginationResponse(
    JobScreeningQuestionResponseDto,
    'Screening questions replaced',
  )
  async replaceWithJobProfile(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: ReplaceJobProfileScreeningQuestionsDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionResponseDto>> {
    const jobScreeningQuestions =
      await this.jobScreeningQuestionsService.replaceWithJobProfile(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening questions replaced',
      data: jobScreeningQuestions,
      total: jobScreeningQuestions.length,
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
        await this.jobsService.getEmployerJobOwner(currentEmployer),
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
      await this.jobsService.getEmployerJobOwner(currentEmployer),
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
      await this.jobsService.getEmployerJobOwner(currentEmployer),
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
      await this.jobsService.getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening question deleted',
    };
  }
}
