import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import { JobApplicationEntity } from '@/job/job-application/entity';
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

    if (dto.jobProfileId) {
      queryBuilder.andWhere('job.jobProfileId = :jobProfileId', {
        jobProfileId: dto.jobProfileId,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return await queryBuilder
      .setFindOptions({
        relations: {
          category: true,
          profile: true,
        },
      })
      .addSelect('job.createdAt')
      .orderBy('job.createdAt', 'DESC')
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

    return await queryBuilder
      .setFindOptions({
        relations: {
          address: true,
        },
      })
      .getManyAndCount();
  }

  async findById(jobId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobId,
      },
      withDeleted,
      relations: {
        school: true,
        category: true,
        profile: true,
        address: true,
        manager: true,
        staffManager: true,
      },
    });
  }

  async findBySlug(slug: string) {
    const { entities, raw } = await this.repository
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
      .addSelect((subQuery) => {
        return subQuery
          .select('COUNT(*)', 'count')
          .from(JobApplicationEntity, 'jobApplication')
          .where('jobApplication.jobId = job.jobId')
          .andWhere('jobApplication.status != :draftStatus', {
            draftStatus: JobApplicationStatusEnum.DRAFT,
          });
      }, 'applicantsCount')
      .getRawAndEntities();

    const job = entities[0];

    if (!job) {
      return null;
    }

    const applicantsCountRaw = raw[0] as
      { applicantsCount: string } | undefined;

    return {
      ...job,
      applicantsCount: Number(applicantsCountRaw?.applicantsCount ?? 0),
    };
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

  async create(dto: CreateJobDto): Promise<JobEntity> {
    const newJobEntity = this.repository.create(dto);
    const newJob = await this.repository.save(newJobEntity);
    return (await this.findById(newJob.jobId)) || newJob;
  }

  async update(job: JobEntity, dto: UpdateJobDto) {
    this.repository.merge(job, dto);
    const updatedJob = await this.repository.save(job);
    return (await this.findById(updatedJob.jobId)) || updatedJob;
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
