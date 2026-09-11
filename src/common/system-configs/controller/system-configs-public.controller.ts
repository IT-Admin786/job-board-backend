import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { SystemConfigResponseDto } from '@/common/system-configs/dto';
import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigsService } from '@/common/system-configs/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';

@Controller('system-configs')
@ApiTags('System Configs Public (Completed)')
export class SystemConfigsPublicController {
  constructor(private readonly systemConfigService: SystemConfigsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find system config based on filters (default show active data)',
  })
  @ApiPaginationResponse(
    SystemConfigResponseDto,
    'System configs found successfully',
  )
  async getConfig(): Promise<ApiPaginationResponseDto<SystemConfigEntity>> {
    const { data, total } = await this.systemConfigService.findAllPublic();

    return {
      success: true,
      message: 'System configs fetched successfully',
      data,
      total,
    };
  }
}
