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
  CreateJobProfileTemplateDto,
  FindJobProfileTemplateDto,
  JobProfileTemplateResponseDto,
  UpdateJobProfileTemplateDto,
} from '@/job/job-profile-templates/dto';
import { JobProfileTemplateEntity } from '@/job/job-profile-templates/entity';
import { JobProfileTemplatesService } from '@/job/job-profile-templates/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-profile-templates')
@ApiTags('Job Profile Templates (Completed)')
@StaffAuth()
export class JobProfileTemplatesController {
  constructor(
    private readonly jobProfileTemplatesService: JobProfileTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job profile templates based on filters',
  })
  @ApiPaginationResponse(
    JobProfileTemplateResponseDto,
    'Job profile templates fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileTemplateDto,
  ): Promise<ApiPaginationResponseDto<JobProfileTemplateEntity>> {
    const { data, total } = await this.jobProfileTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Job profile templates fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobProfileTemplateId')
  @ApiOperation({
    summary: 'Find job profile template based on job profile template id',
  })
  @ApiSuccessResponse(
    JobProfileTemplateResponseDto,
    'Job profile template found successfully',
  )
  async findById(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
  ): Promise<ApiResponseDto<JobProfileTemplateEntity>> {
    const jobProfileTemplate =
      await this.jobProfileTemplatesService.findById(jobProfileTemplateId);

    return {
      success: true,
      message: 'Job profile template found successfully',
      data: jobProfileTemplate,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job profile template' })
  @ApiCreatedSuccessResponse(
    JobProfileTemplateResponseDto,
    'Job profile template created successfully',
  )
  async create(
    @Body() dto: CreateJobProfileTemplateDto,
  ): Promise<ApiResponseDto<JobProfileTemplateEntity>> {
    const jobProfileTemplate =
      await this.jobProfileTemplatesService.create(dto);

    return {
      success: true,
      message: 'Job profile template created successfully',
      data: jobProfileTemplate,
    };
  }

  @Put(':jobProfileTemplateId')
  @ApiOperation({ summary: 'Update job profile template data' })
  @ApiSuccessResponse(
    JobProfileTemplateResponseDto,
    'Job profile template updated successfully',
  )
  async update(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
    @Body() dto: UpdateJobProfileTemplateDto,
  ): Promise<ApiResponseDto<JobProfileTemplateEntity>> {
    const jobProfileTemplate = await this.jobProfileTemplatesService.update(
      jobProfileTemplateId,
      dto,
    );

    return {
      success: true,
      message: 'Job profile template updated successfully',
      data: jobProfileTemplate,
    };
  }

  @Patch(':jobProfileTemplateId/activate')
  @ApiOperation({ summary: 'Activate the job profile template' })
  @ApiSuccessResponse(
    JobProfileTemplateResponseDto,
    'Job profile template activated successfully',
  )
  async activate(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
  ): Promise<ApiResponseDto<JobProfileTemplateEntity>> {
    const jobProfileTemplate =
      await this.jobProfileTemplatesService.activate(jobProfileTemplateId);

    return {
      success: true,
      message: 'Job profile template activated successfully',
      data: jobProfileTemplate,
    };
  }

  @Patch(':jobProfileTemplateId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job profile template' })
  @ApiSuccessResponse(
    JobProfileTemplateResponseDto,
    'Job profile template deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
  ): Promise<ApiResponseDto<JobProfileTemplateEntity>> {
    const jobProfileTemplate =
      await this.jobProfileTemplatesService.deactivate(jobProfileTemplateId);

    return {
      success: true,
      message: 'Job profile template deactivated successfully',
      data: jobProfileTemplate,
    };
  }

  @Delete(':jobProfileTemplateId')
  @ApiOperation({ summary: 'Delete job profile template data' })
  @ApiSuccessResponseNoData('Job profile template deleted successfully')
  async delete(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfileTemplatesService.delete(jobProfileTemplateId);

    return {
      success: true,
      message: 'Job profile template deleted successfully',
    };
  }

  @Patch(':jobProfileTemplateId/restore')
  @ApiOperation({ summary: 'Restore job profile template data' })
  @ApiSuccessResponseNoData('Job profile template restored successfully')
  async restore(
    @UuidParam('jobProfileTemplateId') jobProfileTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfileTemplatesService.restore(jobProfileTemplateId);

    return {
      success: true,
      message: 'Job profile template restored successfully',
    };
  }
}
