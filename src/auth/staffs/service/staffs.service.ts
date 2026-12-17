import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import argon2 from 'argon2';

import { StaffRolesService } from '@/auth/staff-roles/service';
import {
  CreateStaffDto,
  FindStaffDto,
  UpdateStaffDto,
} from '@/auth/staffs/dto';
import { StaffEntity } from '@/auth/staffs/entity';
import { StaffRepository } from '@/auth/staffs/repository';

@Injectable()
export class StaffsService {
  constructor(
    private readonly staffRepository: StaffRepository,
    private readonly staffRolesService: StaffRolesService,
  ) {}

  async create(createStaffDto: CreateStaffDto): Promise<StaffEntity> {
    await this.staffRolesService.findOneById(createStaffDto.staffRoleId);
    await this.checkForConflicts(createStaffDto.email);

    const { password, deactivated, ...rest } = createStaffDto;
    const passwordHash = await argon2.hash(password);
    const deactivatedAt = deactivated === true ? new Date() : null;

    const staffRaw = await this.staffRepository.create({
      ...rest,
      passwordHash,
      deactivatedAt,
    });

    return { ...staffRaw, passwordHash: 'hidden' };
  }

  findAll(dto: FindStaffDto) {
    return this.staffRepository.findAll(dto);
  }

  async findOneById(id: string, withDeleted?: boolean): Promise<StaffEntity> {
    const staff = await this.staffRepository.findOneById(id, withDeleted);

    if (staff === null) {
      throw new NotFoundException('Staff member not found');
    }

    return staff;
  }

  async findOneByEmail(email: string): Promise<StaffEntity> {
    const staff = await this.staffRepository.findOneByEmail(email);

    if (staff === null) {
      throw new NotFoundException('Staff member not found');
    }

    return staff;
  }

  // For AuthService.staffLogin — returns null instead of throwing so the
  // caller can respond with a generic "invalid credentials" error rather
  // than leaking whether the email exists.
  findOneByEmailForAuth(email: string): Promise<StaffEntity | null> {
    return this.staffRepository.findOneByEmailWithPassword(email);
  }

  // Null when the staff member is missing, deleted or deactivated.
  findOneActiveById(id: string): Promise<StaffEntity | null> {
    return this.staffRepository.findOneActiveById(id);
  }

  // For StaffJwtStrategy — see StaffRepository.findOneByIdWithRole.
  findOneByIdForAuth(id: string): Promise<StaffEntity | null> {
    return this.staffRepository.findOneByIdWithRole(id);
  }

  async update(id: string, updateStaffDto: UpdateStaffDto) {
    const staff = await this.findOneById(id);

    if (
      updateStaffDto.staffRoleId !== undefined &&
      updateStaffDto.staffRoleId !== staff.staffRoleId
    ) {
      await this.staffRolesService.findOneById(updateStaffDto.staffRoleId);
    }

    if (
      updateStaffDto.email !== undefined &&
      updateStaffDto.email !== staff.email
    ) {
      await this.checkForConflicts(updateStaffDto.email, id);
    }

    const { deactivated, ...updateDto } = updateStaffDto;

    let deactivatedAt = staff.deactivatedAt;

    if (deactivated !== undefined) {
      deactivatedAt = deactivated ? (staff.deactivatedAt ?? new Date()) : null;
    }

    return this.staffRepository.update(staff, {
      ...updateDto,
      deactivatedAt,
    });
  }

  async deactivate(id: string): Promise<StaffEntity> {
    const staff = await this.findOneById(id);
    return this.staffRepository.deactivate(staff);
  }

  async activate(id: string): Promise<StaffEntity> {
    const staff = await this.findOneById(id);
    return this.staffRepository.activate(staff);
  }

  async remove(id: string) {
    await this.findOneById(id);
    await this.staffRepository.delete(id);
  }

  async restore(id: string) {
    await this.findOneById(id, true);
    await this.staffRepository.restore(id);
  }

  // ====== Helper functions ======

  private async checkForConflicts(email: string, ignoreId?: string) {
    const conflictingStaff = await this.staffRepository.exists(email, ignoreId);

    if (conflictingStaff !== null) {
      throw new ConflictException(
        'A staff member with this email already exists',
      );
    }
  }
}
