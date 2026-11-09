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
  CreateJobBenefitTemplateDto,
  FindJobBenefitTemplateDto,
  JobBenefitTemplateResponseDto,
  UpdateJobBenefitTemplateDto,
} from '@/job/job-benefit-templates/dto';
import { JobBenefitTemplateEntity } from '@/job/job-benefit-templates/entity';
import { JobBenefitTemplatesService } from '@/job/job-benefit-templates/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-benefit-templates')
@ApiTags('Job Benefit Templates (Completed)')
@StaffAuth()
export class JobBenefitTemplatesController {
  constructor(
    private readonly jobBenefitTemplatesService: JobBenefitTemplatesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find job benefit templates based on filters',
  })
  @ApiPaginationResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit templates fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobBenefitTemplateDto,
  ): Promise<ApiPaginationResponseDto<JobBenefitTemplateEntity>> {
    const { data, total } = await this.jobBenefitTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Job benefit templates fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobBenefitTemplateId')
  @ApiOperation({
    summary: 'Find job benefit template based on job benefit template id',
  })
  @ApiSuccessResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit template found successfully',
  )
  async findById(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
  ): Promise<ApiResponseDto<JobBenefitTemplateEntity>> {
    const jobBenefitTemplate =
      await this.jobBenefitTemplatesService.findById(jobBenefitTemplateId);

    return {
      success: true,
      message: 'Job benefit template found successfully',
      data: jobBenefitTemplate,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job benefit template' })
  @ApiCreatedSuccessResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit template created successfully',
  )
  async create(
    @Body() dto: CreateJobBenefitTemplateDto,
  ): Promise<ApiResponseDto<JobBenefitTemplateEntity>> {
    const jobBenefitTemplate =
      await this.jobBenefitTemplatesService.create(dto);

    return {
      success: true,
      message: 'Job benefit template created successfully',
      data: jobBenefitTemplate,
    };
  }

  @Put(':jobBenefitTemplateId')
  @ApiOperation({ summary: 'Update job benefit template data' })
  @ApiSuccessResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit template updated successfully',
  )
  async update(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
    @Body() dto: UpdateJobBenefitTemplateDto,
  ): Promise<ApiResponseDto<JobBenefitTemplateEntity>> {
    const jobBenefitTemplate = await this.jobBenefitTemplatesService.update(
      jobBenefitTemplateId,
      dto,
    );

    return {
      success: true,
      message: 'Job benefit template updated successfully',
      data: jobBenefitTemplate,
    };
  }

  @Patch(':jobBenefitTemplateId/activate')
  @ApiOperation({ summary: 'Activate the job benefit template' })
  @ApiSuccessResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit template activated successfully',
  )
  async activate(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
  ): Promise<ApiResponseDto<JobBenefitTemplateEntity>> {
    const jobBenefitTemplate =
      await this.jobBenefitTemplatesService.activate(jobBenefitTemplateId);

    return {
      success: true,
      message: 'Job benefit template activated successfully',
      data: jobBenefitTemplate,
    };
  }

  @Patch(':jobBenefitTemplateId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job benefit template' })
  @ApiSuccessResponse(
    JobBenefitTemplateResponseDto,
    'Job benefit template deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
  ): Promise<ApiResponseDto<JobBenefitTemplateEntity>> {
    const jobBenefitTemplate =
      await this.jobBenefitTemplatesService.deactivate(jobBenefitTemplateId);

    return {
      success: true,
      message: 'Job benefit template deactivated successfully',
      data: jobBenefitTemplate,
    };
  }

  @Delete(':jobBenefitTemplateId')
  @ApiOperation({ summary: 'Delete job benefit template data' })
  @ApiSuccessResponseNoData('Job benefit template deleted successfully')
  async delete(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobBenefitTemplatesService.delete(jobBenefitTemplateId);

    return {
      success: true,
      message: 'Job benefit template deleted successfully',
    };
  }

  @Patch(':jobBenefitTemplateId/restore')
  @ApiOperation({ summary: 'Restore job benefit template data' })
  @ApiSuccessResponseNoData('Job benefit template restored successfully')
  async restore(
    @UuidParam('jobBenefitTemplateId') jobBenefitTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.jobBenefitTemplatesService.restore(jobBenefitTemplateId);

    return {
      success: true,
      message: 'Job benefit template restored successfully',
    };
  }
}
