import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateCertificationAreaDto,
  FindCertificationAreaDto,
  UpdateCertificationAreaDto,
} from '@/common/certification-areas/dto';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreaFindOne } from '@/common/certification-areas/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class CertificationAreaRepository {
  constructor(
    @InjectRepository(CertificationAreaEntity, 'postgres')
    private readonly repository: Repository<CertificationAreaEntity>,
  ) {}

  async findAll(dto: FindCertificationAreaDto) {
    const queryBuilder =
      this.repository.createQueryBuilder('certificationArea');

    if (dto.search) {
      queryBuilder.andWhere('certificationArea.name ILIKE :name', {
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

  async findOne(dto: CertificationAreaFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder =
      this.repository.createQueryBuilder('certificationArea');

    if (dto.name) {
      queryBuilder.orWhere('certificationArea.name ILIKE :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'certificationArea.certificationAreaId <> :certificationAreaId',
        {
          certificationAreaId: ignoreId,
        },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(certificationAreaId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        certificationAreaId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateCertificationAreaDto) {
    const newCertificationArea = this.repository.create(dto);
    return this.repository.save(newCertificationArea);
  }

  async update(
    certificationArea: CertificationAreaEntity,
    dto: UpdateCertificationAreaDto,
  ) {
    this.repository.merge(certificationArea, dto);
    return this.repository.save(certificationArea);
  }

  async delete(certificationArea: CertificationAreaEntity) {
    certificationArea.deletedAt = new Date();
    return this.repository.save(certificationArea);
  }

  async restore(certificationArea: CertificationAreaEntity) {
    certificationArea.deletedAt = null;
    return this.repository.save(certificationArea);
  }
}
