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
  CreateMasterDto,
  FindMasterDto,
  MasterResponseDto,
  UpdateMasterDto,
} from '@/common/masters/dto';
import type { MasterEntity } from '@/common/masters/entity';
import { MastersService } from '@/common/masters/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import type { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/masters')
@ApiTags('Masters (Completed)')
@StaffAuth()
export class MastersController {
  constructor(private readonly mastersService: MastersService) {}

  @Get()
  @ApiOperation({
    summary: 'Find masters based on filters (default show active data)',
  })
  @ApiPaginationResponse(MasterResponseDto, 'Masters found successfully')
  async findAll(
    @Query() dto: FindMasterDto,
  ): Promise<ApiPaginationResponseDto<MasterEntity>> {
    const { data, total } = await this.mastersService.findAll(dto);

    return {
      success: true,
      message: 'Masters found successfully',
      data,
      total,
    };
  }

  @Get(':masterId')
  @ApiOperation({ summary: 'Find master based on master id' })
  @ApiSuccessResponse(MasterResponseDto, 'Master found successfully')
  async findOneById(
    @UuidParam('masterId') masterId: string,
  ): Promise<ApiResponseDto<MasterEntity>> {
    const master = await this.mastersService.findOneById(masterId);

    return {
      success: true,
      message: 'Master found successfully',
      data: master,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new master' })
  @ApiCreatedSuccessResponse(MasterResponseDto, 'Master created successfully')
  async create(
    @Body() dto: CreateMasterDto,
  ): Promise<ApiResponseDto<MasterEntity>> {
    const master = await this.mastersService.create(dto);

    return {
      success: true,
      message: 'Master created successfully',
      data: master,
    };
  }

  @Put(':masterId')
  @ApiOperation({ summary: 'Update master data' })
  @ApiSuccessResponse(MasterResponseDto, 'Master updated successfully')
  async update(
    @UuidParam('masterId') masterId: string,
    @Body() dto: UpdateMasterDto,
  ): Promise<ApiResponseDto<MasterEntity>> {
    const master = await this.mastersService.update(masterId, dto);

    return {
      success: true,
      message: 'Master updated successfully',
      data: master,
    };
  }

  @Patch(':masterId/activate')
  @ApiOperation({ summary: 'Activate the master' })
  @ApiSuccessResponse(MasterResponseDto, 'Master activated successfully')
  async activate(@UuidParam('masterId') masterId: string) {
    const master = await this.mastersService.activate(masterId);

    return {
      success: true,
      message: 'Master activated successfully',
      data: master,
    };
  }

  @Patch(':masterId/deactivate')
  @ApiOperation({ summary: 'Deactivate the master' })
  @ApiSuccessResponse(MasterResponseDto, 'Master deactivated successfully')
  async deactivate(@UuidParam('masterId') masterId: string) {
    const master = await this.mastersService.deactivate(masterId);

    return {
      success: true,
      message: 'Master deactivated successfully',
      data: master,
    };
  }

  @Delete(':masterId')
  @ApiOperation({ summary: 'Soft delete the master' })
  @ApiSuccessResponseNoData('Master deleted successfully')
  async remove(@UuidParam('masterId') masterId: string) {
    await this.mastersService.remove(masterId);

    return {
      success: true,
      message: 'Master deleted successfully',
    };
  }

  @Patch(':masterId/restore')
  @ApiOperation({ summary: 'Restore the master' })
  @ApiSuccessResponseNoData('Master restored successfully')
  async restore(@UuidParam('masterId') masterId: string) {
    await this.mastersService.restore(masterId);

    return {
      success: true,
      message: 'Master restored successfully',
    };
  }
}
