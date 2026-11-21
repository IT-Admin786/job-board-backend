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

import { StaffEntity } from '@/auth/staffs/entity';
import {
  CreateSchoolDto,
  FindSchoolDto,
  SchoolResponseDto,
  UpdateSchoolDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('admin/schools')
@ApiTags('Schools')
@StaffAuth()
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find school based on filters',
  })
  @ApiPaginationResponse(SchoolResponseDto, 'Schools fetched successfully')
  async findAll(
    @Query() dto: FindSchoolDto,
  ): Promise<ApiPaginationResponseDto<SchoolEntity>> {
    const { data, total } = await this.schoolsService.findAll(dto);

    return {
      success: true,
      message: 'Schools fetched successfully',
      data,
      total,
    };
  }

  @Get(':schoolId')
  @ApiOperation({
    summary: 'Find school based on school id',
  })
  @ApiSuccessResponse(SchoolResponseDto, 'School found successfully')
  async findById(
    @UuidParam('schoolId') schoolId: string,
  ): Promise<ApiResponseDto<SchoolEntity>> {
    const school = await this.schoolsService.findById(schoolId);

    return {
      success: true,
      message: 'School found successfully',
      data: school,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new school' })
  @ApiCreatedSuccessResponse(SchoolResponseDto, 'School created successfully')
  async create(
    @Body() dto: CreateSchoolDto,
    @CurrentStaff() staff: StaffEntity,
  ): Promise<ApiResponseDto<SchoolEntity>> {
    const school = await this.schoolsService.create(dto, staff);

    return {
      success: true,
      message: 'School created successfully',
      data: school,
    };
  }

  @Put(':schoolId')
  @ApiOperation({ summary: 'Update school data' })
  @ApiSuccessResponse(SchoolResponseDto, 'School updated successfully')
  async update(
    @UuidParam('schoolId') schoolId: string,
    @Body() dto: UpdateSchoolDto,
  ): Promise<ApiResponseDto<SchoolEntity>> {
    const school = await this.schoolsService.update(schoolId, dto);

    return {
      success: true,
      message: 'School updated successfully',
      data: school,
    };
  }

  @Delete(':schoolId')
  @ApiOperation({ summary: 'Delete school data' })
  @ApiSuccessResponseNoData('School deleted successfully')
  async delete(
    @UuidParam('schoolId') schoolId: string,
  ): Promise<ApiResponseDto> {
    await this.schoolsService.delete(schoolId);

    return {
      success: true,
      message: 'School deleted successfully',
    };
  }

  @Patch(':schoolId/restore')
  @ApiOperation({ summary: 'Restore school data' })
  @ApiSuccessResponseNoData('School restored successfully')
  async restore(
    @UuidParam('schoolId') schoolId: string,
  ): Promise<ApiResponseDto> {
    await this.schoolsService.restore(schoolId);

    return {
      success: true,
      message: 'School restored successfully',
    };
  }
}
