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
  CreateJobScreeningIdealAnswerDto,
  FindJobScreeningIdealAnswerDto,
  JobScreeningIdealAnswerResponseDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';
import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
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
@Controller('job-screening-ideal-answers')
@ApiTags('Job Screening Ideal Answers Public')
@EmployerAuth()
export class JobScreeningIdealAnswersPublicController {
  constructor(
    private readonly jobScreeningIdealAnswersService: JobScreeningIdealAnswersService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Find ideal answers on the employer's screening questions",
  })
  @ApiPaginationResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answers retrieved',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @Query() dto: FindJobScreeningIdealAnswerDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const { data, total } = await this.jobScreeningIdealAnswersService.findAll(
      dto,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Ideal answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningIdealAnswerId')
  @ApiOperation({
    summary: "Find an ideal answer on the employer's screening questions",
  })
  @ApiSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer retrieved',
  )
  async findOneById(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.findById(
        jobScreeningIdealAnswerId,
        getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Ideal answer retrieved',
      data: jobScreeningIdealAnswer,
    };
  }

  @Post()
  @ApiOperation({
    summary: "Add an ideal answer to the employer's screening question",
  })
  @ApiCreatedSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer created',
  )
  async create(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: CreateJobScreeningIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.create(
        dto,
        getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Ideal answer created',
      data: jobScreeningIdealAnswer,
    };
  }

  @Put(':jobScreeningIdealAnswerId')
  @ApiOperation({
    summary: "Update an ideal answer on the employer's screening question",
  })
  @ApiSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer updated',
  )
  async update(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
    @Body() dto: UpdateJobScreeningIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.update(
        jobScreeningIdealAnswerId,
        dto,
        getEmployerJobOwner(currentEmployer),
      );

    return {
      success: true,
      message: 'Ideal answer updated',
      data: jobScreeningIdealAnswer,
    };
  }

  @Delete(':jobScreeningIdealAnswerId')
  @ApiOperation({
    summary: "Delete an ideal answer from the employer's screening question",
  })
  @ApiSuccessResponseNoData('Ideal answer deleted')
  async remove(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningIdealAnswersService.delete(
      jobScreeningIdealAnswerId,
      getEmployerJobOwner(currentEmployer),
    );

    return {
      success: true,
      message: 'Ideal answer deleted',
    };
  }
}
