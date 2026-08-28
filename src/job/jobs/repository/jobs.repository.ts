import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CreateJobDto,
  FindJobDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { AddressEntity } from '@/school/addresses/entity';
import { getRadialWhereClause, paginate } from '@/shared/utils';

@Injectable()
export class JobRepository {
  constructor(
    @InjectRepository(JobEntity, 'postgres')
    private readonly repository: Repository<JobEntity>,
  ) {}

  async findAll(dto: FindJobDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (dto.search) {
      queryBuilder.andWhere('job.title ILIKE :title', {
        title: `%${dto.search}%`,
      });
    }

    if (dto.schoolId) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder.getManyAndCount();
  }

  async findAllPublic({
    radialDistanceInMiles,
    search,
    page,
    limit,
    coordinates,
  }: FindJobPublicDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (search) {
      queryBuilder.andWhere('job.title ILIKE :title', {
        title: `%${search}%`,
      });
    }

    if (coordinates) {
      queryBuilder.innerJoinAndSelect(
        AddressEntity,
        'address',
        'address.address_id = job.address_id',
      );
      getRadialWhereClause(
        queryBuilder,
        'address.location',
        coordinates,
        radialDistanceInMiles,
      );
    }

    paginate(queryBuilder, { reqPage: page, reqLimit: limit });

    return await queryBuilder.getManyAndCount();
  }

  async findById(jobId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobId,
      },
      withDeleted,
    });
  }

  async create(dto: CreateJobDto) {
    const newJob = this.repository.create(dto);
    return this.repository.save(newJob);
  }

  async update(job: JobEntity, dto: UpdateJobDto) {
    this.repository.merge(job, dto);
    return this.repository.save(job);
  }

  async delete(job: JobEntity) {
    job.deletedAt = new Date();
    return this.repository.save(job);
  }

  async restore(job: JobEntity) {
    job.deletedAt = null;
    return this.repository.save(job);
  }
}
