import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { MetricsResponseDto } from '@/global/dto';
import { GlobalService } from '@/global/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('global')
@ApiTags('Public Common routes')
export class GlobalController {
  constructor(private readonly appService: GlobalService) {}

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
}
