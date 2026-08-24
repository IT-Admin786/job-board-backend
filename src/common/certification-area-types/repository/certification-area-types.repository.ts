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
import { paginate } from '@/shared/utils';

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

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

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
