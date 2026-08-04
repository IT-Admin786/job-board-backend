import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateCertificationAreaTypeDto,
  FindCertificationAreaTypeDto,
  UpdateCertificationAreaTypeDto,
} from '@/common/certification-area-types/dto';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypeFindOne } from '@/common/certification-area-types/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class CertificationAreaTypeRepository {
  constructor(
    @InjectRepository(CertificationAreaTypeEntity, 'postgres')
    private readonly repository: Repository<CertificationAreaTypeEntity>,
  ) {}

  async findAll(dto: FindCertificationAreaTypeDto) {
    const queryBuilder = this.repository.createQueryBuilder(
      'certificationAreaType',
    );

    if (dto.search) {
      queryBuilder.andWhere('certificationAreaType.name ILIKE :name', {
        name: `%${dto.search}%`,
      });
    }

    const page = Math.max(dto.page || 0, 1);
    const limit = Math.max(dto.limit || 0, DEFAULT_PAGE_LIMIT);

    if (limit) {
      const skipPages = (page - 1) * limit;
      queryBuilder.skip(skipPages).limit(limit);
    }

    return await queryBuilder.getManyAndCount();
  }

  async findOne(dto: CertificationAreaTypeFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder = this.repository.createQueryBuilder(
      'certificationAreaType',
    );

    if (dto.name) {
      queryBuilder.orWhere('certificationAreaType.name ILIKE :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'certificationAreaType.certificationAreaTypeId <> :certificationAreaTypeId',
        {
          certificationAreaTypeId: ignoreId,
        },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(
    certificationAreaTypeId: string,
    withDeleted: boolean = false,
  ) {
    return this.repository.findOne({
      where: {
        certificationAreaTypeId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateCertificationAreaTypeDto) {
    const newCertificationAreaType = this.repository.create(dto);
    return this.repository.save(newCertificationAreaType);
  }

  async update(
    certificationAreaType: CertificationAreaTypeEntity,
    dto: UpdateCertificationAreaTypeDto,
  ) {
    this.repository.merge(certificationAreaType, dto);
    return this.repository.save(certificationAreaType);
  }

  async delete(certificationAreaType: CertificationAreaTypeEntity) {
    certificationAreaType.deletedAt = new Date();
    return this.repository.save(certificationAreaType);
  }

  async restore(certificationAreaType: CertificationAreaTypeEntity) {
    certificationAreaType.deletedAt = null;
    return this.repository.save(certificationAreaType);
  }
}
