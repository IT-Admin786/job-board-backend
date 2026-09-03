import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateStaffRoleDto, UpdateStaffRoleDto } from '@/auth/staff-roles/dto';
import { FindStaffRoleDto } from '@/auth/staff-roles/dto/find-staff-role.dto';
import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { StaffRoleRepository } from '@/auth/staff-roles/repository';

@Injectable()
export class StaffRolesService {
  constructor(private readonly staffRoleRepository: StaffRoleRepository) {}

  async create(createStaffRoleDto: CreateStaffRoleDto) {
    const staffRoleExists = await this.staffRoleRepository.exists(
      createStaffRoleDto.name,
    );

    if (staffRoleExists) {
      throw new ConflictException('Staff role already exists');
    }

    const deactivatedAt = createStaffRoleDto.deactivated ? new Date() : null;

    return this.staffRoleRepository.create({
      ...createStaffRoleDto,
      deactivatedAt,
    });
  }

  findAll(dto: FindStaffRoleDto) {
    return this.staffRoleRepository.findAll(dto);
  }

  async findOneById(id: string, withDeleted?: boolean) {
    const staffRole = await this.staffRoleRepository.findOneById(
      id,
      withDeleted,
    );

    if (!staffRole) {
      throw new NotFoundException('Staff role not found');
    }

    return staffRole;
  }

  async findOneByName(name: string) {
    const staffRole = await this.staffRoleRepository.findOneByName(name);

    if (!staffRole) {
      throw new NotFoundException('Staff role not found');
    }

    return staffRole;
  }

  async update(id: string, updateStaffRoleDto: UpdateStaffRoleDto) {
    const staffRole = await this.findOneById(id);

    if (updateStaffRoleDto.name && updateStaffRoleDto.name !== staffRole.name) {
      const staffRoleExists = await this.staffRoleRepository.exists(
        updateStaffRoleDto.name,
        id,
      );

      if (staffRoleExists) {
        throw new ConflictException('Staff role already exists');
      }
    }

    let deactivatedAt: Date | null = null;
    if (
      updateStaffRoleDto.deactivated !== undefined &&
      updateStaffRoleDto.deactivated
    ) {
      deactivatedAt = new Date();
    }

    return await this.staffRoleRepository.update(staffRole, {
      ...updateStaffRoleDto,
      deactivatedAt,
    });
  }

  async deactivate(id: string): Promise<StaffRoleEntity> {
    const staffRole = await this.findOneById(id);

    return await this.staffRoleRepository.deactivate(staffRole);
  }

  async activate(id: string): Promise<StaffRoleEntity> {
    const staffRole = await this.findOneById(id);

    return this.staffRoleRepository.activate(staffRole);
  }

  async remove(id: string) {
    await this.findOneById(id);
    await this.staffRoleRepository.delete(id);
  }

  async restore(id: string) {
    await this.findOneById(id, true);
    await this.staffRoleRepository.restore(id);
  }
}
