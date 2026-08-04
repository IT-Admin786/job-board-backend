import { Injectable } from '@nestjs/common';

import {
  CreateRolePermissionDto,
  UpdateRolePermissionDto,
} from '@/auth/role-permissions/dto';

@Injectable()
export class RolePermissionsService {
  create(_createRolePermissionDto: CreateRolePermissionDto) {
    return 'This action adds a new rolePermission';
  }

  findAll() {
    return `This action returns all rolePermissions`;
  }

  findOne(id: number) {
    return `This action returns a #${id} rolePermission`;
  }

  update(id: number, _updateRolePermissionDto: UpdateRolePermissionDto) {
    return `This action updates a #${id} rolePermission`;
  }

  remove(id: number) {
    return `This action removes a #${id} rolePermission`;
  }
}
