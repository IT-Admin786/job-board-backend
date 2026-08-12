import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type {
  CreateMasterDto,
  FindMasterDto,
  UpdateMasterDto,
} from '@/common/masters/dto';
import { MasterEntity } from '@/common/masters/entity';
import { MasterFindOne } from '@/common/masters/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class MasterRepository {
  constructor(
    @InjectRepository(MasterEntity, 'postgres')
    private readonly repository: Repository<MasterEntity>,
  ) {}

  async findAll(dto: FindMasterDto) {
    const queryBuilder = this.repository.createQueryBuilder('master');

    if (dto.search) {
      queryBuilder.andWhere('master.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    if (dto.activeStatus === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('master.deactivatedAt IS NOT NULL');
    } else if (dto.activeStatus !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('master.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: MasterFindOne, ignoreId?: string) {
    if (!dto.name) return null;

    const queryBuilder = this.repository.createQueryBuilder('master');

    queryBuilder.where('master.name ILIKE :name', { name: dto.name });

    if (ignoreId) {
      queryBuilder.andWhere('master.masterId <> :masterId', {
        masterId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findOneById(masterId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        masterId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateMasterDto) {
    const newMaster = this.repository.create(dto);
    return this.repository.save(newMaster);
  }

  async update(master: MasterEntity, dto: UpdateMasterDto) {
    this.repository.merge(master, dto);
    return this.repository.save(master);
  }

  async activate(master: MasterEntity) {
    master.deactivatedAt = null;
    return this.repository.save(master);
  }

  async deactivate(master: MasterEntity) {
    master.deactivatedAt = new Date();
    return this.repository.save(master);
  }

  async remove(master: MasterEntity) {
    master.deletedAt = new Date();
    return this.repository.save(master);
  }

  async restore(master: MasterEntity) {
    master.deletedAt = null;
    return this.repository.save(master);
  }
}
