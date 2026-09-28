import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Not, Repository } from 'typeorm';

import { FindMobileNumberDto } from '@/auth/mobile-numbers/dto';
import { MobileNumberEntity } from '@/auth/mobile-numbers/entity';
import {
  MobileNumberCreate,
  MobileNumberUpdate,
} from '@/auth/mobile-numbers/types';
import { applyBooleanQueryFilter, paginate } from '@/shared/utils';

@Injectable()
export class MobileNumberRepository {
  constructor(
    @InjectRepository(MobileNumberEntity, 'postgres')
    private readonly repository: Repository<MobileNumberEntity>,
  ) {}

  async findAll(dto: FindMobileNumberDto) {
    const queryBuilder = this.repository.createQueryBuilder('mobiles');

    if (dto.contactId) {
      queryBuilder.andWhere('mobiles.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.mobileType) {
      queryBuilder.andWhere('mobiles.mobileType = :mobileType', {
        mobileType: dto.mobileType,
      });
    }

    applyBooleanQueryFilter(
      queryBuilder,
      'mobiles.verifiedAt IS NOT NULL',
      'mobiles.verifiedAt IS NULL',
      dto.verified,
    );

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findById(mobileId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { mobileId },
      withDeleted,
    });
  }

  async exists(mobile: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        mobile,
        ...(ignoreId && {
          mobileId: Not(ignoreId),
        }),
      },
    });
  }

  async existsMany(mobiles: string[], ignoreId?: string) {
    return this.repository.find({
      where: {
        mobile: In(mobiles),
        ...(ignoreId && {
          mobileId: Not(ignoreId),
        }),
      },
    });
  }

  async findOneByMobile(mobile: string, ignoreId?: string) {
    return this.repository.findOne({
      where: {
        mobile,
        ...(ignoreId && {
          mobileId: Not(ignoreId),
        }),
      },
    });
  }

  async create(dto: MobileNumberCreate) {
    const newMobileNumber = this.repository.create(dto);
    return await this.repository.save(newMobileNumber);
  }

  async createMany(mobilesDto: MobileNumberCreate[], manager?: EntityManager) {
    const repository = manager
      ? manager.getRepository(MobileNumberEntity)
      : this.repository;

    const newMobileNumbers: MobileNumberEntity[] = [];
    for (const mobile of mobilesDto) {
      newMobileNumbers.push(repository.create(mobile));
    }
    return await repository.save(newMobileNumbers);
  }

  async update(mobile: MobileNumberEntity, dto: MobileNumberUpdate) {
    this.repository.merge(mobile, dto);
    return this.repository.save(mobile);
  }

  async delete(mobile: MobileNumberEntity) {
    mobile.deletedAt = new Date();
    return this.repository.save(mobile);
  }

  async deleteMany(mobileIds: string[], manager?: EntityManager) {
    const repository = manager
      ? manager.getRepository(MobileNumberEntity)
      : this.repository;

    await repository.softDelete({ mobileId: In(mobileIds) });
  }

  async restore(mobile: MobileNumberEntity) {
    mobile.deletedAt = null;
    return this.repository.save(mobile);
  }
}
