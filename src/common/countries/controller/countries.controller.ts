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
  CreateCountryDto,
  FindCountryDto,
  UpdateCountryDto,
} from '@/common/countries/dto';
import type { ApiResponseDto } from '@/shared/dto';
import type { CountryEntity } from '@/common/countries/entities';
import { CountriesService } from '@/common/countries/service/countries.service';

@Controller('countries')
@ApiTags('Countries')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find countries based on filters (default show active data)',
  })
  async findAll(
    @Query() dto: FindCountryDto,
  ): Promise<ApiResponseDto<CountryEntity[]>> {
    const { data, total } = await this.countriesService.findAll(dto);

    return {
      success: true,
      message: 'Countries found successfully',
      data,
      total,
    };
  }

  @Get(':countryId')
  @ApiOperation({ summary: 'Find country based on country id' })
  async findById(
    @Param('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.findById(+countryId);

    return {
      success: true,
      message: 'Country found successfully',
      data: country,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new country' })
  async create(
    @Body() dto: CreateCountryDto,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.create(dto);

    return {
      success: true,
      message: 'Country created successfully',
      data: country,
    };
  }

  @Put(':countryId')
  @ApiOperation({ summary: 'Update country data' })
  async update(
    @Param('countryId') countryId: string,
    @Body() dto: UpdateCountryDto,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.update(+countryId, dto);

    return {
      success: true,
      message: 'Country updated successfully',
      data: country,
    };
  }

  @Patch(':countryId/activate')
  @ApiOperation({ summary: 'Activate the country' })
  async activate(
    @Param('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.activate(+countryId);

    return {
      success: true,
      message: 'Country activated successfully',
      data: country,
    };
  }

  @Patch(':countryId/deactivate')
  @ApiOperation({ summary: 'Deactivate the country' })
  async deactivate(
    @Param('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.deactivate(+countryId);

    return {
      success: true,
      message: 'Country deactivated successfully',
      data: country,
    };
  }

  @Delete(':countryId')
  @ApiOperation({ summary: 'Soft delete the country' })
  async delete(
    @Param('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.delete(+countryId);

    return {
      success: true,
      message: 'Country deleted successfully',
      data: country,
    };
  }

  @Patch(':countryId/restore')
  @ApiOperation({ summary: 'Restore the country' })
  async restore(
    @Param('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.restore(+countryId);

    return {
      success: true,
      message: 'Country restored successfully',
      data: country,
    };
  }
}
