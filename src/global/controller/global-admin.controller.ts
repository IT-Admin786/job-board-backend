import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { LocationAutocompleteDto, LocationResponseDto } from '@/global/dto';
import { GlobalService } from '@/global/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

// Admin-scoped copy of the public location autocomplete, so the admin portal
// can reach it through its /admin request helpers.
@Controller('admin')
@ApiTags('Admin Common Routes')
@StaffAuth()
export class GlobalAdminController {
  constructor(private readonly globalService: GlobalService) {}

  @Get('locations/autocomplete')
  @ApiPaginationResponse(
    LocationResponseDto,
    'Get Location autocomplete for a search',
  )
  async getLocationAutocomplete(
    @Query() dto: LocationAutocompleteDto,
  ): Promise<ApiPaginationResponseDto<LocationResponseDto>> {
    const data = await this.globalService.getLocationAutocomplete(dto);

    return {
      success: true,
      message: 'Fetched location autocompletes successfully',
      data,
      total: data.length,
    };
  }
}
