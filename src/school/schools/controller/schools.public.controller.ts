import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindSchoolPublicDto,
  SchoolPublicResponseDto,
  SchoolPublicSummaryResponseDto,
} from '@/school/schools/dto';
import { SchoolsService } from '@/school/schools/service';
import {
  SchoolPublicSummary,
  SchoolWithOpenJobsCount,
} from '@/school/schools/types';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  SlugParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('schools')
@ApiTags('Schools Public')
export class SchoolsPublicController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find listed schools with their open jobs count, for job seekers',
  })
  @ApiPaginationResponse(
    SchoolPublicResponseDto,
    'Schools fetched successfully',
  )
  async findAll(
    @Query() dto: FindSchoolPublicDto,
  ): Promise<ApiPaginationResponseDto<SchoolWithOpenJobsCount>> {
    const { data, total } = await this.schoolsService.findAllPublic(dto);

    return {
      success: true,
      message: 'Schools fetched successfully',
      data,
      total,
    };
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get the number of listed schools and their open jobs',
  })
  @ApiSuccessResponse(
    SchoolPublicSummaryResponseDto,
    'School summary fetched successfully',
  )
  async getSummary(): Promise<ApiResponseDto<SchoolPublicSummary>> {
    const summary = await this.schoolsService.getPublicSummary();

    return {
      success: true,
      message: 'School summary fetched successfully',
      data: summary,
    };
  }

  // After summary, so "summary" isn't read as a slug.
  @Get(':slug')
  @ApiOperation({
    summary: 'Find a listed school by its slug, for job seekers',
  })
  @ApiSuccessResponse(SchoolPublicResponseDto, 'School found successfully')
  async findBySlug(
    @SlugParam('slug') slug: string,
  ): Promise<ApiResponseDto<SchoolWithOpenJobsCount>> {
    const school = await this.schoolsService.findPublicBySlug(slug);

    return {
      success: true,
      message: 'School found successfully',
      data: school,
    };
  }
}
