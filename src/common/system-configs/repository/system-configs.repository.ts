import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import {
  CreateSystemConfigDto,
  FindSystemConfigDto,
  UpdateSystemConfigDto,
} from '@/common/system-configs/dto';
import { SystemConfigEntity } from '@/common/system-configs/entity';
import { SystemConfigFindOne } from '@/common/system-configs/types';
import { ActiveStatusEnum, BooleanStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class SystemConfigRepository {
  constructor(
    @InjectRepository(SystemConfigEntity, 'postgres')
    private readonly repository: Repository<SystemConfigEntity>,
  ) {}

  async findAll(dto: FindSystemConfigDto) {
    const queryBuilder = this.repository.createQueryBuilder('systemConfig');

    if (dto.search) {
      queryBuilder.andWhere('systemConfig.configKey ILIKE :key', {
        key: `%${dto.search}%`,
      });
    }

    if (dto.inputType) {
      queryBuilder.andWhere('systemConfig.inputType = :inputType', {
        inputType: dto.inputType,
      });
    }

    if (dto.systemDefined && dto.systemDefined !== BooleanStatusEnum.ALL) {
      if (dto.systemDefined === BooleanStatusEnum.TRUE) {
        queryBuilder.andWhere('systemConfig.isSystemConfig = TRUE');
      } else {
        queryBuilder.andWhere('systemConfig.isSystemConfig = FALSE');
      }
    }

    if (dto.activeStatus === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('systemConfig.deactivatedAt IS NOT NULL');
    } else if (dto.activeStatus !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('systemConfig.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findAllPublic() {
    const queryBuilder = this.repository.createQueryBuilder();
    return await queryBuilder
      .setFindOptions({
        select: {
          configKey: true,
          configValue: true,
          inputType: true,
        },
      })
      .getManyAndCount();
  }

  async findOne(dto: SystemConfigFindOne, ignoreId?: string) {
    if (!dto.configKey) return null;
    const queryBuilder = this.repository.createQueryBuilder('systemConfig');

    if (dto.configKey) {
      queryBuilder.orWhere('systemConfig.configKey ILIKE :configKey', {
        configKey: dto.configKey,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere('systemConfig.systemConfigId <> :systemConfigId', {
        systemConfigId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findActiveByKey(configKey: string) {
    return this.repository.findOne({
      where: { configKey, deactivatedAt: IsNull() },
    });
  }

  async findById(systemConfigId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        systemConfigId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateSystemConfigDto) {
    const newSystemConfig = this.repository.create(dto);
    return this.repository.save(newSystemConfig);
  }

  async update(systemConfig: SystemConfigEntity, dto: UpdateSystemConfigDto) {
    this.repository.merge(systemConfig, dto);
    return this.repository.save(systemConfig);
  }

  async activate(systemConfig: SystemConfigEntity) {
    systemConfig.deactivatedAt = null;
    return this.repository.save(systemConfig);
  }

  async deactivate(systemConfig: SystemConfigEntity) {
    systemConfig.deactivatedAt = new Date();
    return this.repository.save(systemConfig);
  }

  async delete(systemConfig: SystemConfigEntity) {
    systemConfig.deletedAt = new Date();
    return this.repository.save(systemConfig);
  }

  async restore(systemConfig: SystemConfigEntity) {
    systemConfig.deletedAt = null;
    return this.repository.save(systemConfig);
  }
}
