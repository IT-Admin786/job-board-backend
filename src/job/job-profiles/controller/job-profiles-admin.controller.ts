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
  CreateJobProfileDto,
  FindJobProfileDto,
  JobProfileResponseDto,
  UpdateJobProfileDto,
} from '@/job/job-profiles/dto';
import { JobProfileEntity } from '@/job/job-profiles/entity';
import { JobProfilesService } from '@/job/job-profiles/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-profiles')
@ApiTags('Job Profiles (Completed)')
@StaffAuth()
export class JobProfilesController {
  constructor(private readonly jobProfilesService: JobProfilesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find job profiles based on filters',
  })
  @ApiPaginationResponse(
    JobProfileResponseDto,
    'Job profiles fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobProfileDto,
  ): Promise<ApiPaginationResponseDto<JobProfileResponseDto>> {
    const { data, total } = await this.jobProfilesService.findAll(dto);

    return {
      success: true,
      message: 'Job profiles fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobProfileId')
  @ApiOperation({ summary: 'Find job profile based on job profile id' })
  @ApiSuccessResponse(JobProfileResponseDto, 'Job profile found successfully')
  async findById(
    @UuidParam('jobProfileId') jobProfileId: string,
  ): Promise<ApiResponseDto<JobProfileEntity>> {
    const jobProfile = await this.jobProfilesService.findById(jobProfileId);

    return {
      success: true,
      message: 'Job profile found successfully',
      data: jobProfile,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job profile' })
  @ApiCreatedSuccessResponse(
    JobProfileResponseDto,
    'Job profile created successfully',
  )
  async create(
    @Body() dto: CreateJobProfileDto,
  ): Promise<ApiResponseDto<JobProfileEntity>> {
    const jobProfile = await this.jobProfilesService.create(dto);

    return {
      success: true,
      message: 'Job profile created successfully',
      data: jobProfile,
    };
  }

  @Put(':jobProfileId')
  @ApiOperation({ summary: 'Update job profile data' })
  @ApiSuccessResponse(JobProfileResponseDto, 'Job profile updated successfully')
  async update(
    @UuidParam('jobProfileId') jobProfileId: string,
    @Body() dto: UpdateJobProfileDto,
  ): Promise<ApiResponseDto<JobProfileEntity>> {
    const jobProfile = await this.jobProfilesService.update(jobProfileId, dto);

    return {
      success: true,
      message: 'Job profile updated successfully',
      data: jobProfile,
    };
  }

  @Patch(':jobProfileId/activate')
  @ApiOperation({ summary: 'Activate the job profile' })
  @ApiSuccessResponse(
    JobProfileResponseDto,
    'Job profile activated successfully',
  )
  async activate(
    @UuidParam('jobProfileId') jobProfileId: string,
  ): Promise<ApiResponseDto<JobProfileEntity>> {
    const jobProfile = await this.jobProfilesService.activate(jobProfileId);

    return {
      success: true,
      message: 'Job profile activated successfully',
      data: jobProfile,
    };
  }

  @Patch(':jobProfileId/deactivate')
  @ApiOperation({ summary: 'Deactivate the job profile' })
  @ApiSuccessResponse(
    JobProfileResponseDto,
    'Job profile deactivated successfully',
  )
  async deactivate(
    @UuidParam('jobProfileId') jobProfileId: string,
  ): Promise<ApiResponseDto<JobProfileEntity>> {
    const jobProfile = await this.jobProfilesService.deactivate(jobProfileId);

    return {
      success: true,
      message: 'Job profile deactivated successfully',
      data: jobProfile,
    };
  }

  @Delete(':jobProfileId')
  @ApiOperation({ summary: 'Delete job profile data' })
  @ApiSuccessResponseNoData('Job profile deleted successfully')
  async delete(
    @UuidParam('jobProfileId') jobProfileId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfilesService.delete(jobProfileId);

    return {
      success: true,
      message: 'Job profile deleted successfully',
    };
  }

  @Patch(':jobProfileId/restore')
  @ApiOperation({ summary: 'Restore job profile data' })
  @ApiSuccessResponseNoData('Job profile restored successfully')
  async restore(
    @UuidParam('jobProfileId') jobProfileId: string,
  ): Promise<ApiResponseDto> {
    await this.jobProfilesService.restore(jobProfileId);

    return {
      success: true,
      message: 'Job profile restored successfully',
    };
  }
}
