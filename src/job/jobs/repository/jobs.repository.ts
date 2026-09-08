import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository, SelectQueryBuilder } from 'typeorm';

import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import {
  CreateJobDto,
  FindJobDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { BooleanStatusEnum } from '@/shared/types';
import {
  getDistanceSelect,
  getRadialWhereClause,
  paginate,
} from '@/shared/utils';

@Injectable()
export class JobRepository {
  constructor(
    @InjectRepository(JobEntity, 'postgres')
    private readonly repository: Repository<JobEntity>,
    @InjectRepository(JobApplicationEntity, 'postgres')
    private readonly applicationRepository: Repository<JobApplicationEntity>,
  ) {}

  async count(dto: FindJobDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (dto.schoolId) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    this.applyCommonJobFilters(queryBuilder, 'job', dto);

    if (dto.status) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    return queryBuilder.getCount();
  }

  async findAll(dto: FindJobDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (dto.schoolId) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    this.applyCommonJobFilters(queryBuilder, 'job', dto);

    if (dto.status) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder
      .setFindOptions({
        relations: {
          category: true,
        },
      })
      .getManyAndCount();
  }

  async findAllPublic(dto: FindJobPublicDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    this.applyCommonJobFilters(queryBuilder, 'job', dto);

    if (dto.featured) {
      if (dto.featured === BooleanStatusEnum.TRUE) {
        queryBuilder.andWhere('job.featured = TRUE');
      } else if (dto.featured === BooleanStatusEnum.FALSE) {
        queryBuilder.andWhere('job.featured = FALSE');
      }
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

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

  async findBySlug(slug: string) {
    return this.repository
      .createQueryBuilder('job')
      .where('job.slug = :slug', { slug })
      .setFindOptions({
        relations: {
          category: true,
          address: true,
          school: true,
          manager: true,
          staffManager: true,
        },
        select: {
          manager: {
            contactId: true,
            firstName: true,
            lastName: true,
            profileUrl: true,
          },
          staffManager: {
            staffId: true,
            firstName: true,
            lastName: true,
            profileUrl: true,
          },
        },
      })
      .getOne();
  }

  async findSimilar(job: JobEntity, limit: number = 3) {
    if (!job.address?.location) {
      return [];
    }

    const [longitude, latitude] = job.address.location.coordinates;

    const queryBuilder = this.repository
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.address', 'address')
      .leftJoinAndSelect('job.school', 'school');

    getRadialWhereClause(
      queryBuilder,
      'address.location',
      { latitude, longitude },
      25,
    );

    const distanceAlias = getDistanceSelect(queryBuilder, 'address.location', {
      latitude,
      longitude,
    });

    queryBuilder
      .andWhere('job.jobCategoryId = :jobCategoryId', {
        jobCategoryId: job.jobCategoryId,
      })
      .andWhere('job.jobId != :jobId', { jobId: job.jobId })
      .orderBy(distanceAlias, 'ASC')
      .take(limit);

    return queryBuilder.getMany();
  }

  async countApplicants(jobId: string) {
    return this.applicationRepository.count({
      where: {
        jobId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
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

  // ====== Helper functions ======

  private applyCommonJobFilters(
    queryBuilder: SelectQueryBuilder<JobEntity>,
    alias: string,
    dto: FindJobPublicDto,
  ) {
    if (dto.search) {
      queryBuilder.andWhere(`${alias}.title ILIKE :title`, {
        title: `%${dto.search}%`,
      });
    }

    if (dto.jobCategoryId) {
      queryBuilder.andWhere(`${alias}.jobCategoryId  = :jobCategoryId`, {
        jobCategoryId: dto.jobCategoryId,
      });
    }

    if (dto.coordinates) {
      queryBuilder.innerJoinAndSelect(
        AddressEntity,
        'address',
        `address.addressId = ${alias}.addressId`,
      );
      getRadialWhereClause(
        queryBuilder,
        'address.location',
        dto.coordinates,
        dto.radialDistanceInMiles,
      );
    }

    return queryBuilder;
  }
}
