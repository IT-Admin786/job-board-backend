import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  LocationAutocompleteDto,
  LocationResponseDto,
  LocationReverseDto,
  MetricsResponseDto,
} from '@/global/dto';
import { GlobalService } from '@/global/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { FileUploadService } from '@/shared/modules/file-upload';
import { FileUploadFolderEnum } from '@/shared/types';

@Controller('global')
@ApiTags('Public Common routes')
export class GlobalController {
  constructor(
    private readonly appService: GlobalService,
    private readonly fileUploadService: FileUploadService,
  ) {}

  @Get('metrics')
  @ApiSuccessResponse(MetricsResponseDto, 'Fetched metrics successfully')
  async getMetrics(): Promise<ApiResponseDto<MetricsResponseDto>> {
    const data = await this.appService.getMetrics();

    return {
      success: true,
      message: 'Fetched metrics successfully',
      data,
    };
  }

  @Get('locations/autocomplete')
  @ApiPaginationResponse(
    LocationResponseDto,
    'Get Location autocomplete for a search',
  )
  async getLocationAutocomplete(
    @Query() dto: LocationAutocompleteDto,
  ): Promise<ApiPaginationResponseDto<LocationResponseDto>> {
    const data = await this.appService.getLocationAutocomplete(dto);
    return {
      success: true,
      message: 'Fetched location autocompletes successfully',
      data,
      total: data.length,
    };
  }

  @Get('location/reverse')
  @ApiSuccessResponse(
    LocationResponseDto,
    'Get reverse geo encoded location from latitude, longitude',
  )
  async getLocationReverse(
    @Query() dto: LocationReverseDto,
  ): Promise<ApiResponseDto<LocationResponseDto | null>> {
    const data = await this.appService.getLocationReverse(dto);

    return {
      success: true,
      message: 'Fetched location reverse successfully',
      data,
    };
  }

  @Post('upload')
  @UploadFile('file')
  async upload(@UploadedFile() file: Express.Multer.File) {
    return this.fileUploadService.upload(file, FileUploadFolderEnum.TEST);
  }
}
