import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Not, Repository } from 'typeorm';

import { FindStaffDto } from '@/auth/staffs/dto';
import { StaffEntity } from '@/auth/staffs/entity';
import { RepoCreateStaff, RepoUpdateStaff } from '@/auth/staffs/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class StaffRepository {
  constructor(
    @InjectRepository(StaffEntity, 'postgres')
    private readonly repository: Repository<StaffEntity>,
  ) {}

  create(dto: RepoCreateStaff) {
    const newStaff = this.repository.create(dto);
    return this.repository.save(newStaff);
  }

  exists(email: string, ignoreId?: string) {
    const whereQuery: FindOptionsWhere<StaffEntity> = {
      email: email,
    };

    if (ignoreId) {
      whereQuery.staffId = Not(ignoreId);
    }

    return this.repository.findOne({
      where: whereQuery,
    });
  }

  findAll(dto: FindStaffDto) {
    const query = this.repository.createQueryBuilder('staff');

    query.leftJoinAndSelect('staff.staffRole', 'staffRole');

    if (dto.search) {
      query.andWhere(
        `(CONCAT(staff.firstName, ' ', staff.lastName) ILIKE :search  OR staff.email ILIKE :search)`,
        { search: `%${dto.search}%` },
      );
    }

    if (dto.staffRoleId) {
      query.andWhere('staff.staffRoleId = :staffRoleId', {
        staffRoleId: dto.staffRoleId,
      });
    }

    switch (dto.status) {
      case ActiveStatusEnum.ALL:
        break;
      case ActiveStatusEnum.INACTIVE:
        query.andWhere('staff.deactivatedAt IS NOT NULL');
        break;
      default:
        query.andWhere('staff.deactivatedAt IS NULL');
        break;
    }

    paginate(query, { reqPage: dto.page, reqLimit: dto.limit });

    return query
      .setFindOptions({
        relations: {
          staffRole: true,
        },
      })
      .getManyAndCount();
  }

  findOneById(id: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        staffId: id,
      },
      withDeleted,
    });
  }

  // Null when the staff member is missing, deleted or deactivated.
  findOneActiveById(id: string) {
    return this.repository.findOne({
      where: {
        staffId: id,
        deactivatedAt: IsNull(),
      },
    });
  }

  findOneByEmail(email: string) {
    return this.repository.findOne({
      where: {
        email: email,
      },
    });
  }

  // For admin login only — passwordHash has `select: false` on the entity,
  // so it must be explicitly re-selected here. staffRole is joined since
  // login needs the role name to authorize as admin.
  findOneByEmailWithPassword(email: string) {
    return this.repository
      .createQueryBuilder('staff')
      .addSelect('staff.passwordHash')
      .leftJoinAndSelect('staff.staffRole', 'staffRole')
      .where('staff.email = :email', { email })
      .andWhere('staff.deletedAt IS NULL')
      .getOne();
  }

  // For StaffJwtStrategy — re-checks the staff's current active status on
  // every request rather than trusting the JWT payload, so deactivating a
  // staff member takes effect immediately.
  findOneByIdWithRole(id: string) {
    return this.repository.findOne({
      where: { staffId: id },
      relations: { staffRole: true },
    });
  }

  update(staff: StaffEntity, dto: RepoUpdateStaff) {
    this.repository.merge(staff, dto);
    return this.repository.save(staff);
  }

  deactivate(staff: StaffEntity) {
    staff.deactivatedAt = new Date();
    return this.repository.save(staff);
  }

  activate(staff: StaffEntity) {
    staff.deactivatedAt = null;
    return this.repository.save(staff);
  }

  delete(id: string) {
    return this.repository.softDelete({ staffId: id });
  }

  restore(id: string) {
    return this.repository.restore({ staffId: id });
  }
}
