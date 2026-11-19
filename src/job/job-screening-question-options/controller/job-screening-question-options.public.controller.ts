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
  CreateJobScreeningQuestionOptionDto,
  FindJobScreeningQuestionOptionDto,
  JobScreeningQuestionOptionResponseDto,
  UpdateJobScreeningQuestionOptionDto,
} from '@/job/job-screening-question-options/dto';
import { JobScreeningQuestionOptionsService } from '@/job/job-screening-question-options/service';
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
@Controller('job-screening-question-options')
@ApiTags('Job Screening Question Options Public')
@EmployerAuth()
export class JobScreeningQuestionOptionsPublicController {
  constructor(
    private readonly jobScreeningQuestionOptionsService: JobScreeningQuestionOptionsService,
    private readonly jobsService: JobsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Find screening question options on the employer's jobs",
  })
  @ApiPaginationResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question options retrieved',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindJobScreeningQuestionOptionDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const { data, total } =
      await this.jobScreeningQuestionOptionsService.findAll(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening question options retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionOptionId')
  @ApiOperation({
    summary: "Find a screening question option on the employer's jobs",
  })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option retrieved',
  )
  async findOneById(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.findById(
        jobScreeningQuestionOptionId,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening question option retrieved',
      data: jobScreeningQuestionOption,
    };
  }

  @Post()
  @ApiOperation({
    summary: "Add an option to a screening question on the employer's job",
  })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option created',
  )
  async create(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: CreateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.create(
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening question option created',
      data: jobScreeningQuestionOption,
    };
  }

  @Put(':jobScreeningQuestionOptionId')
  @ApiOperation({
    summary: "Update a screening question option on the employer's job",
  })
  @ApiSuccessResponse(
    JobScreeningQuestionOptionResponseDto,
    'Screening question option updated',
  )
  async update(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
    @Body() dto: UpdateJobScreeningQuestionOptionDto,
  ): Promise<ApiResponseDto<JobScreeningQuestionOptionResponseDto>> {
    const jobScreeningQuestionOption =
      await this.jobScreeningQuestionOptionsService.update(
        jobScreeningQuestionOptionId,
        dto,
        await this.jobsService.getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Screening question option updated',
      data: jobScreeningQuestionOption,
    };
  }

  @Delete(':jobScreeningQuestionOptionId')
  @ApiOperation({
    summary: "Delete a screening question option from the employer's job",
  })
  @ApiSuccessResponseNoData('Screening question option deleted')
  async remove(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningQuestionOptionId')
    jobScreeningQuestionOptionId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionOptionsService.delete(
      jobScreeningQuestionOptionId,
      await this.jobsService.getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Screening question option deleted',
    };
  }
}
