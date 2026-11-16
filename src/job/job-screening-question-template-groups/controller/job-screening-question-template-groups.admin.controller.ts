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
  CreateJobScreeningQuestionTemplateGroupDto,
  FindJobScreeningQuestionTemplateGroupDto,
  JobScreeningQuestionTemplateGroupDetailResponseDto,
  UpdateJobScreeningQuestionTemplateGroupDto,
} from '@/job/job-screening-question-template-groups/dto';
import { JobScreeningQuestionTemplateGroupsService } from '@/job/job-screening-question-template-groups/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-screening-question-template-groups')
@ApiTags('Job Screening Question Template Groups Admin')
@StaffAuth()
export class JobScreeningQuestionTemplateGroupsAdminController {
  constructor(
    private readonly jobScreeningQuestionTemplateGroupsService: JobScreeningQuestionTemplateGroupsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find screening question template groups based on filters',
  })
  @ApiPaginationResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template groups retrieved',
  )
  async findAll(
    @Query() dto: FindJobScreeningQuestionTemplateGroupDto,
  ): Promise<
    ApiPaginationResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const { data, total } =
      await this.jobScreeningQuestionTemplateGroupsService.findAll(dto);

    return {
      success: true,
      message: 'Screening question template groups retrieved',
      data,
      total,
    };
  }

  @Get(':jobScreeningQuestionTemplateGroupId')
  @ApiOperation({ summary: 'Find screening question template group by id' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template group retrieved',
  )
  async findOneById(
    @UuidParam('jobScreeningQuestionTemplateGroupId')
    jobScreeningQuestionTemplateGroupId: string,
  ): Promise<
    ApiResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupsService.findById(
        jobScreeningQuestionTemplateGroupId,
      );

    return {
      success: true,
      message: 'Screening question template group retrieved',
      data: jobScreeningQuestionTemplateGroup,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new screening question template group' })
  @ApiCreatedSuccessResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template group created',
  )
  async create(
    @Body() dto: CreateJobScreeningQuestionTemplateGroupDto,
  ): Promise<
    ApiResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupsService.create(dto);

    return {
      success: true,
      message: 'Screening question template group created',
      data: jobScreeningQuestionTemplateGroup,
    };
  }

  @Put(':jobScreeningQuestionTemplateGroupId')
  @ApiOperation({ summary: 'Update screening question template group' })
  @ApiSuccessResponse(
    JobScreeningQuestionTemplateGroupDetailResponseDto,
    'Screening question template group updated',
  )
  async update(
    @UuidParam('jobScreeningQuestionTemplateGroupId')
    jobScreeningQuestionTemplateGroupId: string,
    @Body() dto: UpdateJobScreeningQuestionTemplateGroupDto,
  ): Promise<
    ApiResponseDto<JobScreeningQuestionTemplateGroupDetailResponseDto>
  > {
    const jobScreeningQuestionTemplateGroup =
      await this.jobScreeningQuestionTemplateGroupsService.update(
        jobScreeningQuestionTemplateGroupId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question template group updated',
      data: jobScreeningQuestionTemplateGroup,
    };
  }

  @Delete(':jobScreeningQuestionTemplateGroupId')
  @ApiOperation({ summary: 'Delete screening question template group' })
  @ApiSuccessResponseNoData('Screening question template group deleted')
  async remove(
    @UuidParam('jobScreeningQuestionTemplateGroupId')
    jobScreeningQuestionTemplateGroupId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplateGroupsService.delete(
      jobScreeningQuestionTemplateGroupId,
    );

    return {
      success: true,
      message: 'Screening question template group deleted',
    };
  }

  @Patch(':jobScreeningQuestionTemplateGroupId/restore')
  @ApiOperation({ summary: 'Restore screening question template group' })
  @ApiSuccessResponseNoData('Screening question template group restored')
  async restore(
    @UuidParam('jobScreeningQuestionTemplateGroupId')
    jobScreeningQuestionTemplateGroupId: string,
  ): Promise<ApiResponseDto> {
    await this.jobScreeningQuestionTemplateGroupsService.restore(
      jobScreeningQuestionTemplateGroupId,
    );

    return {
      success: true,
      message: 'Screening question template group restored',
    };
  }
}
