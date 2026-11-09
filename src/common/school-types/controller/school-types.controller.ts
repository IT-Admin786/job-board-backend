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
  CreateSchoolTypeDto,
  FindSchoolTypeDto,
  SchoolTypeResponseDto,
  UpdateSchoolTypeDto,
} from '@/common/school-types/dto';
import { SchoolTypeEntity } from '@/common/school-types/entity';
import { SchoolTypesService } from '@/common/school-types/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/school-types')
@ApiTags('School Types (Completed)')
@StaffAuth()
export class SchoolTypesController {
  constructor(private readonly schoolTypesService: SchoolTypesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find school type based on filters',
  })
  @ApiPaginationResponse(
    SchoolTypeResponseDto,
    'School types fetched successfully',
  )
  async findAll(
    @Query() dto: FindSchoolTypeDto,
  ): Promise<ApiPaginationResponseDto<SchoolTypeEntity>> {
    const { data, total } = await this.schoolTypesService.findAll(dto);

    return {
      success: true,
      message: 'School types fetched successfully',
      data,
      total,
    };
  }

  @Get(':schoolTypeId')
  @ApiOperation({
    summary: 'Find school type based on school type id',
  })
  @ApiSuccessResponse(SchoolTypeResponseDto, 'School type found successfully')
  async findById(
    @UuidParam('schoolTypeId') schoolTypeId: string,
  ): Promise<ApiResponseDto<SchoolTypeEntity>> {
    const schoolType = await this.schoolTypesService.findById(schoolTypeId);

    return {
      success: true,
      message: 'School type found successfully',
      data: schoolType,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new school type' })
  @ApiCreatedSuccessResponse(
    SchoolTypeResponseDto,
    'School type created successfully',
  )
  async create(
    @Body() dto: CreateSchoolTypeDto,
  ): Promise<ApiResponseDto<SchoolTypeEntity>> {
    const schoolType = await this.schoolTypesService.create(dto);

    return {
      success: true,
      message: 'School type created successfully',
      data: schoolType,
    };
  }

  @Put(':schoolTypeId')
  @ApiOperation({ summary: 'Update school type data' })
  @ApiSuccessResponse(SchoolTypeResponseDto, 'School type updated successfully')
  async update(
    @UuidParam('schoolTypeId') schoolTypeId: string,
    @Body() dto: UpdateSchoolTypeDto,
  ): Promise<ApiResponseDto<SchoolTypeEntity>> {
    const schoolType = await this.schoolTypesService.update(schoolTypeId, dto);

    return {
      success: true,
      message: 'School type updated successfully',
      data: schoolType,
    };
  }

  @Delete(':schoolTypeId')
  @ApiOperation({ summary: 'Delete school type data' })
  @ApiSuccessResponseNoData('School type deleted successfully')
  async delete(
    @UuidParam('schoolTypeId') schoolTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.schoolTypesService.delete(schoolTypeId);

    return {
      success: true,
      message: 'School type deleted successfully',
    };
  }

  @Patch(':schoolTypeId/restore')
  @ApiOperation({ summary: 'Restore school type data' })
  @ApiSuccessResponseNoData('School type restored successfully')
  async restore(
    @UuidParam('schoolTypeId') schoolTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.schoolTypesService.restore(schoolTypeId);

    return {
      success: true,
      message: 'School type restored successfully',
    };
  }
}
