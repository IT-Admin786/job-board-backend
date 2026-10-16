import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateSystemConfigDto,
  FindSystemConfigDto,
  SystemConfigResponseDto,
  UpdateSystemConfigDto,
} from '@/common/system-configs/dto';
import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigsService } from '@/common/system-configs/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/system-configs')
@StaffAuth()
@ApiTags('System Configs (Completed)')
export class SystemConfigsController {
  constructor(private readonly systemConfigService: SystemConfigsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find system config based on filters (default show active data)',
  })
  @ApiPaginationResponse(
    SystemConfigResponseDto,
    'System configs found successfully',
  )
  async findAll(
    @Query() dto: FindSystemConfigDto,
  ): Promise<ApiPaginationResponseDto<SystemConfigEntity>> {
    const { data, total } = await this.systemConfigService.findAll(dto);

    return {
      success: true,
      message: 'System configs found successfully',
      data,
      total,
    };
  }

  @Get(':systemConfigId')
  @ApiOperation({ summary: 'Find system config based on system config id' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config found successfully',
  )
  async findById(
    @Param('systemConfigId', new ParseUUIDPipe()) systemConfigId: string,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig =
      await this.systemConfigService.findById(systemConfigId);

    return {
      success: true,
      message: 'System config found successfully',
      data: systemConfig,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new system config' })
  @ApiCreatedSuccessResponse(
    SystemConfigResponseDto,
    'System config created successfully',
  )
  async create(
    @Body() dto: CreateSystemConfigDto,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig = await this.systemConfigService.create(dto);

    return {
      success: true,
      message: 'System config created successfully',
      data: systemConfig,
    };
  }

  @Put(':systemConfigId')
  @ApiOperation({ summary: 'Update system config data' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config updated successfully',
  )
  async update(
    @Param('systemConfigId', new ParseUUIDPipe()) systemConfigId: string,
    @Body() dto: UpdateSystemConfigDto,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig = await this.systemConfigService.update(
      systemConfigId,
      dto,
    );

    return {
      success: true,
      message: 'System config updated successfully',
      data: systemConfig,
    };
  }

  @Patch(':systemConfigId/activate')
  @ApiOperation({ summary: 'Activate the system config' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config activated successfully',
  )
  async activate(
    @Param('systemConfigId', new ParseUUIDPipe()) systemConfigId: string,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig =
      await this.systemConfigService.activate(systemConfigId);

    return {
      success: true,
      message: 'System config activated successfully',
      data: systemConfig,
    };
  }

  @Patch(':systemConfigId/deactivate')
  @ApiOperation({ summary: 'Deactivate the system config' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config deactivated successfully',
  )
  async deactivate(
    @Param('systemConfigId', new ParseUUIDPipe()) systemConfigId: string,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig =
      await this.systemConfigService.deactivate(systemConfigId);

    return {
      success: true,
      message: 'System config deactivated successfully',
      data: systemConfig,
    };
  }

  @Delete(':systemConfigId')
  @ApiOperation({ summary: 'Delete the system config' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config deleted successfully',
  )
  async delete(
    @Param('systemConfigId', new ParseUUIDPipe()) systemConfigId: string,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig = await this.systemConfigService.delete(systemConfigId);

    return {
      success: true,
      message: 'System config deleted successfully',
      data: systemConfig,
    };
  }

  @Patch(':systemConfigId/restore')
  @ApiOperation({ summary: 'Restore the system config' })
  @ApiSuccessResponse(
    SystemConfigResponseDto,
    'System config restored successfully',
  )
  async restore(
    @Param('systemConfigId') systemConfigId: string,
  ): Promise<ApiResponseDto<SystemConfigEntity>> {
    const systemConfig = await this.systemConfigService.restore(systemConfigId);

    return {
      success: true,
      message: 'System config restored successfully',
      data: systemConfig,
    };
  }
}
