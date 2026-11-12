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
  CreateJobScreeningTemplateIdealAnswerDto,
  FindJobScreeningTemplateIdealAnswerDto,
  JobScreeningTemplateIdealAnswerResponseDto,
  UpdateJobScreeningTemplateIdealAnswerDto,
} from '@/job/job-screening-template-ideal-answers/dto';
import { JobScreeningTemplateIdealAnswersService } from '@/job/job-screening-template-ideal-answers/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-template-ideal-answers')
@ApiTags('Job Screening Template Ideal Answers Admin')
@StaffAuth()
export class JobScreeningTemplateIdealAnswersAdminController {
  constructor(
    private readonly jobScreeningTemplateIdealAnswersService: JobScreeningTemplateIdealAnswersService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job screening template ideal answers based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answers retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningTemplateIdealAnswerDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningTemplateIdealAnswerResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningTemplateIdealAnswersService.findAll(dto);

    return {
      success: true,
      message: 'Template ideal answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningTemplateIdealAnswerId')
  @ApiOperation({
    summary: 'Find job screening template ideal answer by id',
  })
  @ApiSuccessResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answer retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningTemplateIdealAnswerId')
    jobScreeningTemplateIdealAnswerId: string,
  ): Promise<ApiResponseDto<JobScreeningTemplateIdealAnswerResponseDto>> {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswersService.findById(
        jobScreeningTemplateIdealAnswerId,
      );

    return {
      success: true,
      message: 'Template ideal answer retrieved',
      data: jobScreeningTemplateIdealAnswer,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Create new job screening template ideal answer',
  })
  @ApiCreatedSuccessResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answer created',
  )
  async create(
    @Body() dto: CreateJobScreeningTemplateIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningTemplateIdealAnswerResponseDto>> {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswersService.create(dto);

    return {
      success: true,
      message: 'Template ideal answer created',
      data: jobScreeningTemplateIdealAnswer,
    };
  }

  @Put(':jobScreeningTemplateIdealAnswerId')
  @ApiOperation({ summary: 'Update job screening template ideal answer' })
  @ApiSuccessResponse(
    JobScreeningTemplateIdealAnswerResponseDto,
    'Template ideal answer updated',
  )
  async update(
    @UuidParam('jobScreeningTemplateIdealAnswerId')
    jobScreeningTemplateIdealAnswerId: string,
    @Body() dto: UpdateJobScreeningTemplateIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningTemplateIdealAnswerResponseDto>> {
    const jobScreeningTemplateIdealAnswer =
      await this.jobScreeningTemplateIdealAnswersService.update(
        jobScreeningTemplateIdealAnswerId,
        dto,
      );

    return {
      success: true,
      message: 'Template ideal answer updated',
      data: jobScreeningTemplateIdealAnswer,
    };
  }

  @Delete(':jobScreeningTemplateIdealAnswerId')
  @ApiOperation({ summary: 'Delete job screening template ideal answer' })
  @ApiSuccessResponseNoData('Template ideal answer deleted')
  async remove(
    @UuidParam('jobScreeningTemplateIdealAnswerId')
    jobScreeningTemplateIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningTemplateIdealAnswersService.delete(
      jobScreeningTemplateIdealAnswerId,
    );

    return {
      success: true,
      message: 'Template ideal answer deleted',
    };
  }

  @Patch(':jobScreeningTemplateIdealAnswerId/restore')
  @ApiOperation({ summary: 'Restore job screening template ideal answer' })
  @ApiSuccessResponseNoData('Template ideal answer restored')
  async restore(
    @UuidParam('jobScreeningTemplateIdealAnswerId')
    jobScreeningTemplateIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningTemplateIdealAnswersService.restore(
      jobScreeningTemplateIdealAnswerId,
    );

    return {
      success: true,
      message: 'Template ideal answer restored',
    };
  }
}
