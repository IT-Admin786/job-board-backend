import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindSchoolPublicDto,
  SchoolPublicResponseDto,
  SchoolPublicSummaryResponseDto,
  SchoolStateResponseDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import { SchoolPublicSummary, SchoolState } from '@/school/schools/types';
import {
  ApiPaginationResponse,
  ApiSuccessArrayResponse,
  ApiSuccessResponse,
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
  ): Promise<ApiPaginationResponseDto<SchoolEntity>> {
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

  @Get('states')
  @ApiOperation({
    summary: 'Get the states that have listed schools, for the state filter',
  })
  @ApiSuccessArrayResponse(SchoolStateResponseDto)
  async findStates(): Promise<ApiResponseDto<SchoolState[]>> {
    const states = await this.schoolsService.findPublicStates();

    return {
      success: true,
      message: 'School states fetched successfully',
      data: states,
    };
  }
}
