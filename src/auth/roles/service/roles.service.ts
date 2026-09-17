import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CreateRoleDto, UpdateRoleDto } from '@/auth/roles/dto';
import { FindRoleDto } from '@/auth/roles/dto/find-role.dto';
import { RoleEntity } from '@/auth/roles/entity';
import { RoleRepository } from '@/auth/roles/repository';

// No migration seeds a role by this (or any) name in every environment —
// only a dev-only demo seeder does — so callers must resolve it through
// RolesService rather than ever hardcoding a role_id.
const APPLICANT_ROLE_NAME = 'candidate';

@Injectable()
export class RolesService {
  constructor(private readonly roleRepository: RoleRepository) {}

  /**
   * Resolves the Applicant/Candidate role by name, auto-provisioning it if
   * this environment's database doesn't have it yet. Exists so flows that
   * need an applicant role never hardcode a role_id. Matches case-
   * insensitively — a role with this name may already have been created
   * outside CreateRoleDto's lowercasing (e.g. dev seed data as "Candidate")
   * — to avoid ending up with two semantically-duplicate role rows differing
   * only in case.
   */
  async findOrCreateApplicantRole(): Promise<RoleEntity> {
    const existing =
      await this.roleRepository.findOneByNameCaseInsensitive(
        APPLICANT_ROLE_NAME,
      );
    if (existing) return existing;

    try {
      return await this.create({ name: APPLICANT_ROLE_NAME });
    } catch (error) {
      // Another concurrent call may have created it between our lookup and
      // our create attempt — re-resolve rather than fail the caller.
      if (error instanceof ConflictException) {
        const createdConcurrently =
          await this.roleRepository.findOneByNameCaseInsensitive(
            APPLICANT_ROLE_NAME,
          );
        if (createdConcurrently) return createdConcurrently;
      }
      throw error;
    }
  }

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
    const role = await this.findOneById(id);

    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const roleExists = await this.roleRepository.exists(
        updateRoleDto.name,
        id,
      );

      if (roleExists) {
        throw new ConflictException('Role already exists');
      }
    }

    return await this.roleRepository.update(role, updateRoleDto);
  }

  async deactivate(id: string): Promise<RoleEntity> {
    const role = await this.findOneById(id);

    return await this.roleRepository.deactivate(role);
  }

  async activate(id: string): Promise<RoleEntity> {
    const role = await this.findOneById(id);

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
