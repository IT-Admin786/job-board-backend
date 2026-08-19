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
  CreateDistrictAddressDto,
  DistrictAddressResponseDto,
  FindDistrictAddressDto,
  UpdateDistrictAddressDto,
} from '@/school/district-addresses/dto';
import { DistrictAddressEntity } from '@/school/district-addresses/entity';
import { DistrictAddressesService } from '@/school/district-addresses/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('district-addresses')
@ApiTags('District Addresses')
export class DistrictAddressesController {
  constructor(
    private readonly districtAddressesService: DistrictAddressesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find district address based on filters',
  })
  @ApiPaginationResponse(
    DistrictAddressResponseDto,
    'District addresses fetched successfully',
  )
  async findAll(
    @Query() dto: FindDistrictAddressDto,
  ): Promise<ApiPaginationResponseDto<DistrictAddressEntity>> {
    const { data, total } = await this.districtAddressesService.findAll(dto);

    return {
      success: true,
      message: 'District addresses fetched successfully',
      data,
      total,
    };
  }

  @Get(':districtAddressId')
  @ApiOperation({
    summary: 'Find district address based on district address id',
  })
  @ApiSuccessResponse(
    DistrictAddressResponseDto,
    'District address found successfully',
  )
  async findById(
    @UuidParam('districtAddressId') districtAddressId: string,
  ): Promise<ApiResponseDto<DistrictAddressEntity>> {
    const districtAddress =
      await this.districtAddressesService.findById(districtAddressId);

    return {
      success: true,
      message: 'District address found successfully',
      data: districtAddress,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new district address' })
  @ApiCreatedSuccessResponse(
    DistrictAddressResponseDto,
    'District address created successfully',
  )
  async create(
    @Body() dto: CreateDistrictAddressDto,
  ): Promise<ApiResponseDto<DistrictAddressEntity>> {
    const districtAddress = await this.districtAddressesService.create(dto);

    return {
      success: true,
      message: 'District address created successfully',
      data: districtAddress,
    };
  }

  @Put(':districtAddressId')
  @ApiOperation({ summary: 'Update district address data' })
  @ApiSuccessResponse(
    DistrictAddressResponseDto,
    'District address updated successfully',
  )
  async update(
    @UuidParam('districtAddressId') districtAddressId: string,
    @Body() dto: UpdateDistrictAddressDto,
  ): Promise<ApiResponseDto<DistrictAddressEntity>> {
    const districtAddress = await this.districtAddressesService.update(
      districtAddressId,
      dto,
    );

    return {
      success: true,
      message: 'District address updated successfully',
      data: districtAddress,
    };
  }

  @Delete(':districtAddressId')
  @ApiOperation({ summary: 'Delete district address data' })
  @ApiSuccessResponseNoData('District address deleted successfully')
  async delete(
    @UuidParam('districtAddressId') districtAddressId: string,
  ): Promise<ApiResponseDto> {
    await this.districtAddressesService.delete(districtAddressId);

    return {
      success: true,
      message: 'District address deleted successfully',
    };
  }

  @Patch(':districtAddressId/restore')
  @ApiOperation({ summary: 'Restore district address data' })
  @ApiSuccessResponseNoData('District address restored successfully')
  async restore(
    @UuidParam('districtAddressId') districtAddressId: string,
  ): Promise<ApiResponseDto> {
    await this.districtAddressesService.restore(districtAddressId);

    return {
      success: true,
      message: 'District address restored successfully',
    };
  }
}
