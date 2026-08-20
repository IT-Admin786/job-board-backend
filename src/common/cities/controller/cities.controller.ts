import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CityResponseDto,
  CreateCityDto,
  FindCityDto,
  UpdateCityDto,
} from '@/common/cities/dto';
import { CityEntity } from '@/common/cities/entity';
import { CitiesService } from '@/common/cities/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('cities')
@ApiTags('Cities (Completed)')
export class CitiesController {
  constructor(private readonly citiesService: CitiesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find cities based on filters (default show active data)',
  })
  @ApiPaginationResponse(CityResponseDto, 'Cities fetched successfully')
  async findAll(
    @Query() dto: FindCityDto,
  ): Promise<ApiPaginationResponseDto<CityEntity>> {
    const { data, total } = await this.citiesService.findAll(dto);

    return {
      success: true,
      message: 'Cities fetched successfully',
      data,
      total,
    };
  }

  @Get(':cityId')
  @ApiOperation({ summary: 'Find city based on state id' })
  @ApiSuccessResponse(CityResponseDto, 'City found successfully')
  async findById(
    @Param('cityId') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.findById(+cityId);

    return {
      success: true,
      message: 'City found successfully',
      data: city,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new city' })
  @ApiCreatedSuccessResponse(CityResponseDto, 'Cities created successfully')
  async create(
    @Body() dto: CreateCityDto,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.create(dto);

    return {
      success: true,
      message: 'City created successfully',
      data: city,
    };
  }

  @Put(':cityId')
  @ApiOperation({ summary: 'Update city data' })
  @ApiSuccessResponse(CityResponseDto, 'City updated successfully')
  async update(
    @Param('cityId') cityId: string,
    @Body() dto: UpdateCityDto,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.update(+cityId, dto);

    return {
      success: true,
      message: 'City updated successfully',
      data: city,
    };
  }

  @Patch(':cityId/activate')
  @ApiOperation({ summary: 'Activate the city' })
  @ApiSuccessResponse(CityResponseDto, 'City activated successfully')
  async activate(
    @Param('cityId') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.activate(+cityId);

    return {
      success: true,
      message: 'City activated successfully',
      data: city,
    };
  }

  @Patch(':cityId/deactivate')
  @ApiOperation({ summary: 'Deactivate the city' })
  @ApiSuccessResponse(CityResponseDto, 'City deactivated successfully')
  async deactivate(
    @Param('cityId') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.deactivate(+cityId);

    return {
      success: true,
      message: 'City deactivated successfully',
      data: city,
    };
  }

  @Delete(':cityId')
  @ApiOperation({ summary: 'Delete the city' })
  @ApiSuccessResponse(CityResponseDto, 'City deleted successfully')
  async delete(
    @Param('cityId') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.delete(+cityId);

    return {
      success: true,
      message: 'City deleted successfully',
      data: city,
    };
  }

  @Patch(':cityId/restore')
  @ApiOperation({ summary: 'Restore the city' })
  @ApiSuccessResponse(CityResponseDto, 'City restored successfully')
  async restore(
    @Param('cityId') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.restore(+cityId);

    return {
      success: true,
      message: 'City restored successfully',
      data: city,
    };
  }
}
