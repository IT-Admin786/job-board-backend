import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateBenefitDto,
  FindBenefitDto,
  UpdateBenefitDto,
} from '@/job/benefits/dto';
import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitFindOne } from '@/job/benefits/types';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants';

@Injectable()
export class BenefitRepository {
  constructor(
    @InjectRepository(BenefitEntity, 'postgres')
    private readonly repository: Repository<BenefitEntity>,
  ) {}

  async findAll(dto: FindBenefitDto) {
    const queryBuilder = this.repository.createQueryBuilder('benefit');

    if (dto.search) {
      queryBuilder.andWhere('benefit.name ILIKE :name', {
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

  async findOne(dto: BenefitFindOne, ignoreId?: string) {
    if (!dto.name) return null;
    const queryBuilder = this.repository.createQueryBuilder('benefit');

    if (dto.name) {
      queryBuilder.orWhere('benefit.name ILIKE :name', { name: dto.name });
    }

    if (ignoreId) {
      queryBuilder.andWhere('benefit.benefitId <> :benefitId', {
        benefitId: ignoreId,
      });
    }

    return queryBuilder.getOne();
  }

  async findById(benefitId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        benefitId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateBenefitDto) {
    const newBenefit = this.repository.create(dto);
    return this.repository.save(newBenefit);
  }

  async update(benefit: BenefitEntity, dto: UpdateBenefitDto) {
    this.repository.merge(benefit, dto);
    return this.repository.save(benefit);
  }

  async delete(benefit: BenefitEntity) {
    benefit.deletedAt = new Date();
    return this.repository.save(benefit);
  }

  async restore(benefit: BenefitEntity) {
    benefit.deletedAt = null;
    return this.repository.save(benefit);
  }
}
