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
  CreateJobScreeningIdealAnswerDto,
  FindJobScreeningIdealAnswerDto,
  JobScreeningIdealAnswerResponseDto,
  UpdateJobScreeningIdealAnswerDto,
} from '@/job/job-screening-ideal-answers/dto';
import { JobScreeningIdealAnswersService } from '@/job/job-screening-ideal-answers/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-ideal-answers')
@ApiTags('Job Screening Ideal Answers Admin')
@StaffAuth()
export class JobScreeningIdealAnswersAdminController {
  constructor(
    private readonly jobScreeningIdealAnswersService: JobScreeningIdealAnswersService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find ideal answers based on filters' })
  @ApiPaginationResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answers retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningIdealAnswerDto,
  ): Promise<ApiPaginationResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const { data, total } =
      await this.jobScreeningIdealAnswersService.findAll(dto);

    return {
      success: true,
      message: 'Ideal answers retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningIdealAnswerId')
  @ApiOperation({ summary: 'Find ideal answer by id' })
  @ApiSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.findById(
        jobScreeningIdealAnswerId,
      );

    return {
      success: true,
      message: 'Ideal answer retrieved',
      data: jobScreeningIdealAnswer,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Add an ideal answer to a screening question' })
  @ApiCreatedSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer created',
  )
  async create(
    @Body() dto: CreateJobScreeningIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.create(dto);

    return {
      success: true,
      message: 'Ideal answer created',
      data: jobScreeningIdealAnswer,
    };
  }

  @Put(':jobScreeningIdealAnswerId')
  @ApiOperation({ summary: 'Update ideal answer' })
  @ApiSuccessResponse(
    JobScreeningIdealAnswerResponseDto,
    'Ideal answer updated',
  )
  async update(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
    @Body() dto: UpdateJobScreeningIdealAnswerDto,
  ): Promise<ApiResponseDto<JobScreeningIdealAnswerResponseDto>> {
    const jobScreeningIdealAnswer =
      await this.jobScreeningIdealAnswersService.update(
        jobScreeningIdealAnswerId,
        dto,
      );

    return {
      success: true,
      message: 'Ideal answer updated',
      data: jobScreeningIdealAnswer,
    };
  }

  @Delete(':jobScreeningIdealAnswerId')
  @ApiOperation({ summary: 'Delete ideal answer' })
  @ApiSuccessResponseNoData('Ideal answer deleted')
  async remove(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningIdealAnswersService.delete(
      jobScreeningIdealAnswerId,
    );

    return {
      success: true,
      message: 'Ideal answer deleted',
    };
  }

  @Patch(':jobScreeningIdealAnswerId/restore')
  @ApiOperation({ summary: 'Restore ideal answer' })
  @ApiSuccessResponseNoData('Ideal answer restored')
  async restore(
    @UuidParam('jobScreeningIdealAnswerId') jobScreeningIdealAnswerId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningIdealAnswersService.restore(
      jobScreeningIdealAnswerId,
    );

    return {
      success: true,
      message: 'Ideal answer restored',
    };
  }
}
