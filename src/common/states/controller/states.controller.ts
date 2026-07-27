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

import { StatesService } from '@/common/states/service';
import {
  CreateStateDto,
  FindStateDto,
  UpdateStateDto,
} from '@/common/states/dto';
import { ApiResponseDto } from '@/shared/dto';
import { StateEntity } from '../entities';

@Controller('states')
@ApiTags('States')
export class StatesController {
  constructor(private readonly statesService: StatesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find states based on filters (default show active data)',
  })
  async findAll(
    @Query() dto: FindStateDto,
  ): Promise<ApiResponseDto<StateEntity[]>> {
    const { data, total } = await this.statesService.findAll(dto);

    return {
      success: true,
      message: 'States found successfully',
      data,
      total,
    };
  }

  @Get(':stateId')
  @ApiOperation({ summary: 'Find state based on state id' })
  async findById(
    @Param('stateId') stateId: string,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.findById(+stateId);

    return {
      success: true,
      message: 'State found successfully',
      data: state,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new state' })
  async create(
    @Body() dto: CreateStateDto,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.create(dto);

    return {
      success: true,
      message: 'State created successfully',
      data: state,
    };
  }

  @Put(':stateId')
  @ApiOperation({ summary: 'Update state data' })
  async update(
    @Param('stateId') stateId: string,
    @Body() dto: UpdateStateDto,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.update(+stateId, dto);

    return {
      success: true,
      message: 'State updated successfully',
      data: state,
    };
  }

  @Patch(':stateId/activate')
  @ApiOperation({ summary: 'Activate the state' })
  async activate(
    @Param('stateId') stateId: string,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.activate(+stateId);

    return {
      success: true,
      message: 'State activated successfully',
      data: state,
    };
  }

  @Patch(':stateId/deactivate')
  async deactivate(
    @Param('stateId') stateId: string,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.deactivate(+stateId);

    return {
      success: true,
      message: 'State deactivated successfully',
      data: state,
    };
  }

  @Delete(':stateId')
  async delete(
    @Param('stateId') stateId: string,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.delete(+stateId);

    return {
      success: true,
      message: 'State deleted successfully',
      data: state,
    };
  }

  @Patch(':stateId/restore')
  async restore(
    @Param('stateId') stateId: string,
  ): Promise<ApiResponseDto<StateEntity>> {
    const state = await this.statesService.restore(+stateId);

    return {
      success: true,
      message: 'State restored successfully',
      data: state,
    };
  }
}
