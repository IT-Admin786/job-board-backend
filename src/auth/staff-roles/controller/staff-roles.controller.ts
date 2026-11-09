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
  CreateStaffRoleDto,
  FindStaffRoleDto,
  StaffRoleResponseDto,
  UpdateStaffRoleDto,
} from '@/auth/staff-roles/dto';
import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRolesService } from '@/auth/staff-roles/service';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/staff-roles')
@ApiTags('Staff Roles (Completed)')
@StaffAuth()
export class StaffRolesController {
  constructor(private readonly staffRolesService: StaffRolesService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new staff role',
  })
  @ApiCreatedSuccessResponse(
    StaffRoleResponseDto,
    'Staff role created successfully',
  )
  async create(
    @Body() createStaffRoleDto: CreateStaffRoleDto,
  ): Promise<ApiResponseDto<StaffRoleEntity>> {
    const result = await this.staffRolesService.create(createStaffRoleDto);

    return {
      success: true,
      message: 'Staff role created successfully',
      data: result,
    };
  }

  @Get()
  @ApiOperation({
    summary: 'Find staff roles based on filters',
  })
  @ApiSuccessResponse(StaffRoleResponseDto, 'Staff roles fetched successfully')
  async findAll(
    @Query() findStaffRoleDto: FindStaffRoleDto,
  ): Promise<ApiPaginationResponseDto<StaffRoleEntity>> {
    const [data, total] =
      await this.staffRolesService.findAll(findStaffRoleDto);

    return {
      success: true,
      message: 'Staff roles fetched successfully',
      data,
      total,
    };
  }

  @Get(':staffRoleId')
  @ApiOperation({
    summary: 'Find one staff role based on staff role id',
  })
  @ApiSuccessResponse(StaffRoleResponseDto, 'Staff role fetched successfully')
  async findOneById(
    @UuidParam('staffRoleId') staffRoleId: string,
  ): Promise<ApiResponseDto<StaffRoleEntity>> {
    const staffRole = await this.staffRolesService.findOneById(staffRoleId);

    return {
      success: true,
      message: 'Staff role fetched successfully',
      data: staffRole,
    };
  }

  @Put(':staffRoleId')
  @ApiOperation({
    summary: 'Update staff role data',
  })
  @ApiSuccessResponse(StaffRoleResponseDto, 'Staff role updated successfully')
  async update(
    @UuidParam('staffRoleId') staffRoleId: string,
    @Body() updateStaffRoleDto: UpdateStaffRoleDto,
  ) {
    const updatedStaffRole = await this.staffRolesService.update(
      staffRoleId,
      updateStaffRoleDto,
    );

    return {
      success: true,
      message: 'Staff role updated successfully',
      data: updatedStaffRole,
    };
  }

  @Delete(':staffRoleId')
  @ApiOperation({
    summary: 'Soft delete a staff role',
  })
  @ApiSuccessResponseNoData('Staff role deleted successfully')
  async remove(@UuidParam('staffRoleId') staffRoleId: string) {
    await this.staffRolesService.remove(staffRoleId);
    return {
      success: true,
      message: 'Staff role deleted successfully',
    };
  }

  @Patch('/:staffRoleId/deactivate')
  @ApiOperation({
    summary: 'Deactivate a staff role',
  })
  @ApiSuccessResponse(StaffRoleResponseDto, 'Staff role updated successfully')
  async deactivate(@UuidParam('staffRoleId') staffRoleId: string) {
    const updatedStaffRole =
      await this.staffRolesService.deactivate(staffRoleId);

    return {
      success: true,
      message: 'Staff role deactivated successfully',
      data: updatedStaffRole,
    };
  }

  @Patch('/:staffRoleId/activate')
  @ApiOperation({
    summary: 'Activate a staff role',
  })
  @ApiSuccessResponse(
    StaffRoleResponseDto,
    'Staff role deactivated successfully',
  )
  async activate(@UuidParam('staffRoleId') staffRoleId: string) {
    const updatedStaffRole = await this.staffRolesService.activate(staffRoleId);
    return {
      success: true,
      message: 'Staff role activated successfully',
      data: updatedStaffRole,
    };
  }

  @Patch('/:staffRoleId/restore')
  @ApiOperation({
    summary: 'Restore a staff role',
  })
  @ApiSuccessResponseNoData('Staff role restored successfully')
  async restore(@UuidParam('staffRoleId') staffRoleId: string) {
    await this.staffRolesService.restore(staffRoleId);
    return {
      success: true,
      message: 'Staff role restored successfully',
    };
  }
}
