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
  CreateStaffDto,
  FindStaffDto,
  StaffResponseDto,
  UpdateStaffDto,
} from '@/auth/staffs/dto';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffsService } from '@/auth/staffs/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/staffs')
@ApiTags('Staffs (Completed)')
@StaffAuth()
export class StaffsController {
  constructor(private readonly staffsService: StaffsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new staff member',
  })
  @ApiCreatedSuccessResponse(
    StaffResponseDto,
    'Staff member created successfully',
  )
  async create(
    @Body() createStaffDto: CreateStaffDto,
  ): Promise<ApiResponseDto<StaffEntity>> {
    const result = await this.staffsService.create(createStaffDto);

    return {
      success: true,
      message: 'Staff member created successfully',
      data: result,
    };
  }

  @Get()
  @ApiOperation({
    summary: 'Find staff members based on filters',
  })
  @ApiPaginationResponse(StaffResponseDto, 'Staff members fetched successfully')
  async findAll(
    @Query() findStaffDto: FindStaffDto,
  ): Promise<ApiPaginationResponseDto<StaffEntity>> {
    const [data, total] = await this.staffsService.findAll(findStaffDto);

    return {
      success: true,
      message: 'Staff members fetched successfully',
      data,
      total,
    };
  }

  @Get(':staffId')
  @ApiOperation({
    summary: 'Find one staff member based on staff id',
  })
  @ApiSuccessResponse(StaffResponseDto, 'Staff member fetched successfully')
  async findOneById(
    @UuidParam('staffId') staffId: string,
  ): Promise<ApiResponseDto<StaffEntity>> {
    const staff = await this.staffsService.findOneById(staffId);

    return {
      success: true,
      message: 'Staff member fetched successfully',
      data: staff,
    };
  }

  @Put(':staffId')
  @ApiOperation({
    summary: 'Update staff member data',
  })
  @ApiSuccessResponse(StaffResponseDto, 'Staff member updated successfully')
  async update(
    @UuidParam('staffId') staffId: string,
    @Body() updateStaffDto: UpdateStaffDto,
  ): Promise<ApiResponseDto<StaffEntity>> {
    const updatedStaff = await this.staffsService.update(
      staffId,
      updateStaffDto,
    );

    return {
      success: true,
      message: 'Staff member updated successfully',
      data: updatedStaff,
    };
  }

  @Delete(':staffId')
  @ApiOperation({
    summary: 'Soft delete a staff member',
  })
  @ApiSuccessResponseNoData('Staff member deleted successfully')
  async remove(@UuidParam('staffId') staffId: string): Promise<ApiResponseDto> {
    await this.staffsService.remove(staffId);
    return {
      success: true,
      message: 'Staff member deleted successfully',
    };
  }

  @Patch('/:staffId/deactivate')
  @ApiOperation({
    summary: 'Deactivate a staff member',
  })
  @ApiSuccessResponse(StaffResponseDto, 'Staff member deactivated successfully')
  async deactivate(
    @UuidParam('staffId') staffId: string,
  ): Promise<ApiResponseDto<StaffEntity>> {
    const updatedStaff = await this.staffsService.deactivate(staffId);

    return {
      success: true,
      message: 'Staff member deactivated successfully',
      data: updatedStaff,
    };
  }

  @Patch('/:staffId/activate')
  @ApiOperation({
    summary: 'Activate a staff member',
  })
  @ApiSuccessResponse(StaffResponseDto, 'Staff member activated successfully')
  async activate(
    @UuidParam('staffId') staffId: string,
  ): Promise<ApiResponseDto<StaffEntity>> {
    const updatedStaff = await this.staffsService.activate(staffId);
    return {
      success: true,
      message: 'Staff member activated successfully',
      data: updatedStaff,
    };
  }

  @Patch('/:staffId/restore')
  @ApiOperation({
    summary: 'Restore a staff member',
  })
  @ApiSuccessResponseNoData('Staff member restored successfully')
  async restore(
    @UuidParam('staffId') staffId: string,
  ): Promise<ApiResponseDto> {
    await this.staffsService.restore(staffId);
    return {
      success: true,
      message: 'Staff member restored successfully',
    };
  }
}
