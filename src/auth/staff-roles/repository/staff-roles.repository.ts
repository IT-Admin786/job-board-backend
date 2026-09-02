import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Not, Repository } from 'typeorm';

import { CreateStaffRoleDto, UpdateStaffRoleDto } from '@/auth/staff-roles/dto';
import { FindStaffRoleDto } from '@/auth/staff-roles/dto/find-staff-role.dto';
import { StaffRoleEntity } from '@/auth/staff-roles/entity';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class StaffRoleRepository {
  constructor(
    @InjectRepository(StaffRoleEntity, 'postgres')
    private readonly repository: Repository<StaffRoleEntity>,
  ) {}

  create(dto: CreateStaffRoleDto) {
    const newStaffRole = this.repository.create(dto);
    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        newStaffRole.deactivatedAt = new Date();
      } else {
        newStaffRole.deactivatedAt = null;
      }
    }
    return this.repository.save(newStaffRole);
  }

  exists(name: string, ignoreId?: string) {
    const whereQuery: FindOptionsWhere<StaffRoleEntity> = {
      name: name,
    };

    if (ignoreId) {
      whereQuery.staffRoleId = Not(ignoreId);
    }

    return this.repository.findOne({
      where: whereQuery,
    });
  }

  findAll(dto: FindStaffRoleDto) {
    const query = this.repository.createQueryBuilder('staffRole');

    if (dto.search) {
      query.andWhere('staffRole.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    if (dto.priority) {
      query.andWhere('staffRole.priority = :priority', {
        priority: dto.priority,
      });
    }

    switch (dto.status) {
      case ActiveStatusEnum.ALL:
        break;
      case ActiveStatusEnum.INACTIVE:
        query.andWhere('staffRole.deactivatedAt IS NOT NULL');
        break;
      default:
        query.andWhere('staffRole.deactivatedAt IS NULL');
        break;
    }

    paginate(query, { reqPage: dto.page, reqLimit: dto.limit });

    return query.getManyAndCount();
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        staffRoleId: id,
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

  update(staffRole: StaffRoleEntity, dto: UpdateStaffRoleDto) {
    if (dto.deactivated !== undefined) {
      if (dto.deactivated) {
        staffRole.deactivatedAt = new Date();
      } else {
        staffRole.deactivatedAt = null;
      }
    }

    this.repository.merge(staffRole, dto);
    return this.repository.save(staffRole);
  }

  deactivate(staffRole: StaffRoleEntity) {
    staffRole.deactivatedAt = new Date();
    return this.repository.save(staffRole);
  }

  activate(staffRole: StaffRoleEntity) {
    staffRole.deactivatedAt = null;
    return this.repository.save(staffRole);
  }

  delete(id: string) {
    return this.repository.softDelete({ staffRoleId: id });
  }

  restore(id: string) {
    return this.repository.restore({ staffRoleId: id });
  }
}
