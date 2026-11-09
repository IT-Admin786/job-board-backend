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
  CreateDistrictDto,
  DistrictResponseDto,
  FindDistrictDto,
  UpdateDistrictDto,
} from '@/school/districts/dto';
import { DistrictEntity } from '@/school/districts/entity';
import { DistrictsService } from '@/school/districts/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/districts')
@ApiTags('Districts')
@StaffAuth()
export class DistrictsController {
  constructor(private readonly districtsService: DistrictsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find district based on filters',
  })
  @ApiPaginationResponse(DistrictResponseDto, 'Districts fetched successfully')
  async findAll(
    @Query() dto: FindDistrictDto,
  ): Promise<ApiPaginationResponseDto<DistrictEntity>> {
    const { data, total } = await this.districtsService.findAll(dto);

    return {
      success: true,
      message: 'Districts fetched successfully',
      data,
      total,
    };
  }

  @Get(':districtId')
  @ApiOperation({
    summary: 'Find district based on district id',
  })
  @ApiSuccessResponse(DistrictResponseDto, 'District found successfully')
  async findById(
    @UuidParam('districtId') districtId: string,
  ): Promise<ApiResponseDto<DistrictEntity>> {
    const district = await this.districtsService.findById(districtId);

    return {
      success: true,
      message: 'District found successfully',
      data: district,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new district' })
  @ApiCreatedSuccessResponse(
    DistrictResponseDto,
    'District created successfully',
  )
  async create(
    @Body() dto: CreateDistrictDto,
  ): Promise<ApiResponseDto<DistrictEntity>> {
    const district = await this.districtsService.create(dto);

    return {
      success: true,
      message: 'District created successfully',
      data: district,
    };
  }

  @Put(':districtId')
  @ApiOperation({ summary: 'Update district data' })
  @ApiSuccessResponse(DistrictResponseDto, 'District updated successfully')
  async update(
    @UuidParam('districtId') districtId: string,
    @Body() dto: UpdateDistrictDto,
  ): Promise<ApiResponseDto<DistrictEntity>> {
    const district = await this.districtsService.update(districtId, dto);

    return {
      success: true,
      message: 'District updated successfully',
      data: district,
    };
  }

  @Delete(':districtId')
  @ApiOperation({ summary: 'Delete district data' })
  @ApiSuccessResponseNoData('District deleted successfully')
  async delete(
    @UuidParam('districtId') districtId: string,
  ): Promise<ApiResponseDto> {
    await this.districtsService.delete(districtId);

    return {
      success: true,
      message: 'District deleted successfully',
    };
  }

  @Patch(':districtId/restore')
  @ApiOperation({ summary: 'Restore district data' })
  @ApiSuccessResponseNoData('District restored successfully')
  async restore(
    @UuidParam('districtId') districtId: string,
  ): Promise<ApiResponseDto> {
    await this.districtsService.restore(districtId);

    return {
      success: true,
      message: 'District restored successfully',
    };
  }
}
