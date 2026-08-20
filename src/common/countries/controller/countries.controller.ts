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
  CountryResponseDto,
  CreateCountryDto,
  FindCountryDto,
  UpdateCountryDto,
} from '@/common/countries/dto';
import type { CountryEntity } from '@/common/countries/entity';
import { CountriesService } from '@/common/countries/service/countries.service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  IntParam,
} from '@/shared/decorators';
import type { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('countries')
@ApiTags('Countries (Completed)')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find countries based on filters (default show active data)',
  })
  @ApiPaginationResponse(CountryResponseDto, 'Countries found successfully')
  async findAll(
    @Query() dto: FindCountryDto,
  ): Promise<ApiPaginationResponseDto<CountryEntity>> {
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
  @ApiSuccessResponse(CountryResponseDto, 'Country found successfully')
  async findById(
    @IntParam('countryId') countryId: string,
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
  @ApiCreatedSuccessResponse(CountryResponseDto, 'Country created successfully')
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
  @ApiSuccessResponse(CountryResponseDto, 'Country updated successfully')
  async update(
    @IntParam('countryId') countryId: string,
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
  @ApiSuccessResponse(CountryResponseDto, 'Country activated successfully')
  async activate(
    @IntParam('countryId') countryId: string,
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
  @ApiSuccessResponse(CountryResponseDto, 'Country deactivated successfully')
  async deactivate(
    @IntParam('countryId') countryId: string,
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
  @ApiSuccessResponse(CountryResponseDto, 'Country deleted successfully')
  async delete(
    @IntParam('countryId') countryId: string,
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
  @ApiSuccessResponse(CountryResponseDto, 'Country restored successfully')
  async restore(
    @IntParam('countryId') countryId: string,
  ): Promise<ApiResponseDto<CountryEntity>> {
    const country = await this.countriesService.restore(+countryId);

    return {
      success: true,
      message: 'Country restored successfully',
      data: country,
    };
  }
}
