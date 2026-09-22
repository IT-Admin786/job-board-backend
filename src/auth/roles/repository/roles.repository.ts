import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Not, Repository } from 'typeorm';

import { CreateRoleDto, UpdateRoleDto } from '@/auth/roles/dto';
import { FindRoleDto } from '@/auth/roles/dto/find-role.dto';
import { RoleEntity } from '@/auth/roles/entity';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class RoleRepository {
  constructor(
    @InjectRepository(RoleEntity, 'postgres')
    private readonly repository: Repository<RoleEntity>,
  ) {}

  create(dto: CreateRoleDto) {
    const newRole = this.repository.create(dto);
    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        newRole.deactivatedAt = new Date();
      } else {
        newRole.deactivatedAt = null;
      }
    }
    return this.repository.save(newRole);
  }

  exists(name: string, ignoreId?: string) {
    const whereQuery: FindOptionsWhere<RoleEntity> = {
      name: name,
    };

    if (ignoreId) {
      whereQuery.roleId = Not(ignoreId);
    }

    return this.repository.findOne({
      where: whereQuery,
    });
  }

  // Atomically inserts a role by name, relying on the UNIQUE constraint on
  // `name` (see RoleEntity) — a concurrent insert of the exact same name is
  // ignored rather than throwing, so callers can safely re-fetch instead of
  // handling a unique-constraint violation. Returns undefined when the
  // insert was skipped due to a conflict.
  async insertIgnoringNameConflict(name: string): Promise<string | undefined> {
    const result = await this.repository
      .createQueryBuilder()
      .insert()
      .into(RoleEntity)
      .values({ name })
      .orIgnore()
      .returning(['role_id'])
      .execute();

    const rows = result.raw as Array<{ role_id: string }>;
    return rows[0]?.role_id;
  }

  findAll(dto: FindRoleDto) {
    const query = this.repository.createQueryBuilder('role');

    if (dto.search) {
      query.andWhere('role.name ILIKE :name', { name: `%${dto.search}%` });
    }

    if (dto.priority) {
      query.andWhere('role.priority = :priority', { priority: dto.priority });
    }

    switch (dto.status) {
      case ActiveStatusEnum.ALL:
        break;
      case ActiveStatusEnum.INACTIVE:
        query.andWhere('role.deactivatedAt IS NOT NULL');
        break;
      default:
        query.andWhere('role.deactivatedAt IS NULL');
        break;
    }

    paginate(query, { reqPage: dto.page, reqLimit: dto.limit });

    return query.getManyAndCount();
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        roleId: id,
      },
      withDeleted,
    });
  }

  findOneByName(name: string) {
    return this.repository.findOne({
      where: {
        name: name,
      },
    });
  }

  findOneByNameCaseInsensitive(name: string) {
    return this.repository
      .createQueryBuilder('role')
      .where('LOWER(role.name) = LOWER(:name)', { name })
      .getOne();
  }

  update(role: RoleEntity, dto: UpdateRoleDto) {
    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        role.deactivatedAt = new Date();
      } else {
        role.deactivatedAt = null;
      }
    }

    this.repository.merge(role, dto);
    return this.repository.save(role);
  }

  deactivate(role: RoleEntity) {
    role.deactivatedAt = new Date();
    return this.repository.save(role);
  }

  activate(role: RoleEntity) {
    role.deactivatedAt = null;
    return this.repository.save(role);
  }

  delete(id: string) {
    return this.repository.softDelete({ roleId: id });
  }

  restore(id: string) {
    return this.repository.restore({ roleId: id });
  }
}
