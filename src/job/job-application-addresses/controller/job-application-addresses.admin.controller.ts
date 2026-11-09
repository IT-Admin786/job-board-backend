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
  CreateJobApplicationAddressDto,
  FindJobApplicationAddressDto,
  JobApplicationAddressResponseDto,
  UpdateJobApplicationAddressDto,
} from '@/job/job-application-addresses/dto';
import { JobApplicationAddressesService } from '@/job/job-application-addresses/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-application-addresses')
@ApiTags('Job Application Addresses Admin')
@StaffAuth()
export class JobApplicationAddressesAdminController {
  constructor(
    private readonly jobApplicationAddressesService: JobApplicationAddressesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find job-application addresses based on filters' })
  @ApiPaginationResponse(
    JobApplicationAddressResponseDto,
    'Job-application addresses fetched successfully',
  )
  async findAll(
    @Query() dto: FindJobApplicationAddressDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationAddressResponseDto>> {
    const { data, total } =
      await this.jobApplicationAddressesService.findAll(dto);

    return {
      success: true,
      message: 'Job-application addresses fetched successfully',
      data,
      total,
    };
  }

  @Get(':jobApplicationAddressId')
  @ApiOperation({ summary: 'Find job-application address by id' })
  @ApiSuccessResponse(
    JobApplicationAddressResponseDto,
    'Job-application address found successfully',
  )
  async findOneById(
    @UuidParam('jobApplicationAddressId') jobApplicationAddressId: string,
  ): Promise<ApiResponseDto<JobApplicationAddressResponseDto>> {
    const address = await this.jobApplicationAddressesService.findById(
      jobApplicationAddressId,
    );

    return {
      success: true,
      message: 'Job-application address found successfully',
      data: address,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new job-application address' })
  @ApiCreatedSuccessResponse(
    JobApplicationAddressResponseDto,
    'Job-application address created successfully',
  )
  async create(
    @Body() dto: CreateJobApplicationAddressDto,
  ): Promise<ApiResponseDto<JobApplicationAddressResponseDto>> {
    const address = await this.jobApplicationAddressesService.create(dto);

    return {
      success: true,
      message: 'Job-application address created successfully',
      data: address,
    };
  }

  @Put(':jobApplicationAddressId')
  @ApiOperation({ summary: 'Update job-application address' })
  @ApiSuccessResponse(
    JobApplicationAddressResponseDto,
    'Job-application address updated successfully',
  )
  async update(
    @UuidParam('jobApplicationAddressId') jobApplicationAddressId: string,
    @Body() dto: UpdateJobApplicationAddressDto,
  ): Promise<ApiResponseDto<JobApplicationAddressResponseDto>> {
    const address = await this.jobApplicationAddressesService.update(
      jobApplicationAddressId,
      dto,
    );

    return {
      success: true,
      message: 'Job-application address updated successfully',
      data: address,
    };
  }

  @Delete(':jobApplicationAddressId')
  @ApiOperation({ summary: 'Delete job-application address' })
  @ApiSuccessResponseNoData('Job-application address deleted successfully')
  async remove(
    @UuidParam('jobApplicationAddressId') jobApplicationAddressId: string,
  ): Promise<ApiResponseDto> {
    await this.jobApplicationAddressesService.delete(jobApplicationAddressId);

    return {
      success: true,
      message: 'Job-application address deleted successfully',
    };
  }

  @Patch(':jobApplicationAddressId/restore')
  @ApiOperation({ summary: 'Restore job-application address' })
  @ApiSuccessResponseNoData('Job-application address restored successfully')
  async restore(
    @UuidParam('jobApplicationAddressId') jobApplicationAddressId: string,
  ): Promise<ApiResponseDto> {
    await this.jobApplicationAddressesService.restore(jobApplicationAddressId);

    return {
      success: true,
      message: 'Job-application address restored successfully',
    };
  }
}
