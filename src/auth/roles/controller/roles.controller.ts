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
  CreateRoleDto,
  FindRoleDto,
  RoleResponseDto,
  UpdateRoleDto,
} from '@/auth/roles/dto';
import { RoleEntity } from '@/auth/roles/entity';
import { RolesService } from '@/auth/roles/service';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/roles')
@ApiTags('Roles (Completed)')
@StaffAuth()
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new role',
  })
  @ApiCreatedSuccessResponse(RoleResponseDto, 'Role created successfully')
  async create(
    @Body() createRoleDto: CreateRoleDto,
  ): Promise<ApiResponseDto<RoleEntity>> {
    const result = await this.rolesService.create(createRoleDto);

    return {
      success: true,
      message: 'Role created successfully',
      data: result,
    };
  }

  @Get()
  @ApiOperation({
    summary: 'Find roles based on filters',
  })
  @ApiSuccessResponse(RoleResponseDto, 'Roles fetched successfully')
  async findAll(
    @Query() findRoleDto: FindRoleDto,
  ): Promise<ApiPaginationResponseDto<RoleEntity>> {
    const [data, total] = await this.rolesService.findAll(findRoleDto);

    return {
      success: true,
      message: 'Roles fetched successfully',
      data,
      total,
    };
  }

  @Get(':roleId')
  @ApiOperation({
    summary: 'Find one role based on role id',
  })
  @ApiSuccessResponse(RoleResponseDto, 'Role fetched successfully')
  async findOneById(
    @UuidParam('roleId') roleId: string,
  ): Promise<ApiResponseDto<RoleEntity>> {
    const role = await this.rolesService.findOneById(roleId);

    return {
      success: true,
      message: 'Role fetched successfully',
      data: role,
    };
  }

  @Put(':roleId')
  @ApiOperation({
    summary: 'Update role data',
  })
  @ApiSuccessResponse(RoleResponseDto, 'Role activated successfully')
  async update(
    @UuidParam('roleId') roleId: string,
    @Body() updateRoleDto: UpdateRoleDto,
  ) {
    const updatedRole = await this.rolesService.update(roleId, updateRoleDto);

    return {
      success: true,
      message: 'Role updated successfully',
      data: updatedRole,
    };
  }

  @Delete(':roleId')
  @ApiOperation({
    summary: 'Soft delete a role',
  })
  @ApiSuccessResponseNoData('Role deleted successfully')
  async remove(@UuidParam('roleId') roleId: string) {
    await this.rolesService.remove(roleId);
    return {
      success: true,
      message: 'Role deleted successfully',
    };
  }

  @Patch('/:roleId/deactivate')
  @ApiOperation({
    summary: 'Deactivate a role',
  })
  @ApiSuccessResponse(RoleResponseDto, 'Role updated successfully')
  async deactivate(@UuidParam('roleId') roleId: string) {
    const updatedRole = await this.rolesService.deactivate(roleId);

    return {
      success: true,
      message: 'Role deactivated successfully',
      data: updatedRole,
    };
  }

  @Patch('/:roleId/activate')
  @ApiOperation({
    summary: 'Activate a role',
  })
  @ApiSuccessResponse(RoleResponseDto, 'Role deactivated successfully')
  async activate(@UuidParam('roleId') roleId: string) {
    const updatedRole = await this.rolesService.activate(roleId);
    return {
      success: true,
      message: 'Role activated successfully',
      data: updatedRole,
    };
  }

  @Patch('/:roleId/restore')
  @ApiOperation({
    summary: 'Restore a role',
  })
  @ApiSuccessResponseNoData('Role restored successfully')
  async restore(@UuidParam('roleId') roleId: string) {
    await this.rolesService.restore(roleId);
    return {
      success: true,
      message: 'Role restored successfully',
    };
  }
}
