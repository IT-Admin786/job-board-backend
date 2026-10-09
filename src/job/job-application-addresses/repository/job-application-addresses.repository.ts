import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { FindJobApplicationAddressDto } from '@/job/job-application-addresses/dto';
import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import {
  JobApplicationAddressCreate,
  JobApplicationAddressUpdate,
} from '@/job/job-application-addresses/types';
import { applyAddressFilters, paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationAddressRepository {
  constructor(
    @InjectRepository(JobApplicationAddressEntity, 'postgres')
    private readonly repository: Repository<JobApplicationAddressEntity>,
  ) {}

  async findAll(dto: FindJobApplicationAddressDto) {
    const queryBuilder = this.repository.createQueryBuilder('address');

    // Must run before other filters: the radial filter inside uses `where`,
    // which would discard any earlier `andWhere` conditions.
    applyAddressFilters(queryBuilder, 'address', dto, {
      hasLabel: false,
    });

    if (dto.jobApplicationId) {
      queryBuilder.andWhere('address.jobApplicationId = :jobApplicationId', {
        jobApplicationId: dto.jobApplicationId,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findById(jobApplicationAddressId: string, withDeleted = false) {
    return this.repository.findOne({
      where: { jobApplicationAddressId },
      withDeleted,
    });
  }

  async existsByJobApplicationId(jobApplicationId: string, ignoreId?: string) {
    return this.repository.exists({
      where: {
        jobApplicationId,
        ...(ignoreId && {
          jobApplicationAddressId: Not(ignoreId),
        }),
      },
    });
  }

  async create(dto: JobApplicationAddressCreate) {
    const newAddress = this.repository.create(dto);
    return this.repository.save(newAddress);
  }

  async update(
    address: JobApplicationAddressEntity,
    dto: JobApplicationAddressUpdate,
  ) {
    this.repository.merge(address, dto);
    return this.repository.save(address);
  }

  async delete(jobApplicationAddressId: string) {
    return this.repository.softDelete({ jobApplicationAddressId });
  }

  async restore(jobApplicationAddressId: string) {
    return this.repository.restore({ jobApplicationAddressId });
  }
}
