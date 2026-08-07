import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateRoleDto, UpdateRoleDto } from '@/auth/roles/dto';
import { FindRoleDto } from '@/auth/roles/dto/find-role.dto';
import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from '@/auth/roles/repository';

@Injectable()
export class RolesService {
  constructor(private readonly roleRepository: RoleRepository) {}

  async create(createRoleDto: CreateRoleDto) {
    const roleExists = await this.roleRepository.exists(createRoleDto.name);

    if (roleExists) {
      throw new ConflictException('Role already exists');
    }

    return this.roleRepository.create(createRoleDto);
  }

  findAll(dto: FindRoleDto) {
    return this.roleRepository.findAll(dto);
  }

  async findOneById(id: string, withDeleted?: boolean) {
    const role = await this.roleRepository.findOneById(id, withDeleted);

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async findOneByName(name: string) {
    const role = await this.roleRepository.findOneByName(name);

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async update(id: string, updateRoleDto: UpdateRoleDto) {
    const role = await this.roleRepository.findOneById(id);

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const roleExists = await this.roleRepository.exists(role.name, id);

    if (roleExists) {
      throw new ConflictException('Role already exists');
    }

    return await this.roleRepository.update(role, updateRoleDto);
  }

  async deactivate(id: string): Promise<RoleEntity> {
    const role = await this.roleRepository.findOneById(id);

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return await this.roleRepository.deactivate(role);
  }

  async activate(id: string): Promise<RoleEntity> {
    const role = await this.roleRepository.findOneById(id);

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return this.roleRepository.activate(role);
  }

  async remove(id: string) {
    await this.findOneById(id);
    await this.roleRepository.delete(id);
  }

  async restore(id: string) {
    await this.findOneById(id, true);
    await this.roleRepository.restore(id);
  }
}
