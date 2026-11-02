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

  // The role may not exist yet, so there is no row to lock with FOR UPDATE.
  // A transaction-scoped advisory lock on the lowercased name serialises
  // concurrent callers instead: the second one waits, then finds the row
  // the first one committed. The lock is released on commit/rollback.
  findOrCreateByNameForUpdate(name: string): Promise<RoleEntity> {
    return this.repository.manager.transaction(async (manager) => {
      await manager.query(
        `SELECT pg_advisory_xact_lock(hashtext('roles'), hashtext(LOWER($1)))`,
        [name],
      );

      const existing = await manager
        .createQueryBuilder(RoleEntity, 'role')
        .where('LOWER(role.name) = LOWER(:name)', { name })
        .getOne();
      if (existing) return existing;

      return manager.save(manager.create(RoleEntity, { name }));
    });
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

  findManyByNamesCaseInsensitive(names: string[]) {
    if (names.length === 0) return Promise.resolve([]);

    return this.repository
      .createQueryBuilder('role')
      .where('LOWER(role.name) IN (:...names)', {
        names: names.map((name) => name.toLowerCase()),
      })
      .getMany();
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
