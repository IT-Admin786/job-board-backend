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
  CreateStateDto,
  FindStateDto,
  StateResponseDto,
  UpdateStateDto,
} from '@/common/states/dto';
import { StateEntity } from '@/common/states/entity';
import { StatesService } from '@/common/states/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('states')
@ApiTags('States (Completed)')
export class StatesController {
  constructor(private readonly statesService: StatesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find states based on filters (default show active data)',
  })
  @ApiPaginationResponse(StateResponseDto, 'States found successfully')
  async findAll(
    @Query() dto: FindStateDto,
  ): Promise<ApiPaginationResponseDto<StateEntity>> {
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
  @ApiSuccessResponse(StateResponseDto, 'State found successfully')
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
  @ApiCreatedSuccessResponse(StateResponseDto, 'State created successfully')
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
  @ApiSuccessResponse(StateResponseDto, 'State updated successfully')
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
  @ApiSuccessResponse(StateResponseDto, 'State activated successfully')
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
  @ApiOperation({ summary: 'Deactivate the state' })
  @ApiSuccessResponse(StateResponseDto, 'State deactivated successfully')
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
  @ApiOperation({ summary: 'Delete the state' })
  @ApiSuccessResponse(StateResponseDto, 'State deleted successfully')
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
  @ApiOperation({ summary: 'Restore the state' })
  @ApiSuccessResponse(StateResponseDto, 'State restored successfully')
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
