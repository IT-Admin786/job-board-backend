import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Put,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CitiesService } from '@/common/cities/service';
import { CreateCityDto, FindCityDto, UpdateCityDto } from '@/common/cities/dto';
import { ApiResponseDto } from '@/shared/dto';
import { CityEntity } from '@/common/cities/entities';

@Controller('cities')
@ApiTags('Cities')
export class CitiesController {
  constructor(private readonly citiesService: CitiesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find cities based on filters (default show active data)',
  })
  async findAll(
    @Query() dto: FindCityDto,
  ): Promise<ApiResponseDto<CityEntity[]>> {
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
  async activate(
    @Param('city') cityId: string,
  ): Promise<ApiResponseDto<CityEntity>> {
    const city = await this.citiesService.activate(+cityId);

    return {
      success: true,
      message: 'City activated successfully',
      data: city,
    };
  }

  @Patch(':cityId/deactivate')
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
