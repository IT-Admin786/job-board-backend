import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';

import { EmailEntity } from '@/auth/emails/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  FindJobDto,
  FindJobPerformanceDto,
  FindJobPublicDto,
  UpdateJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import {
  CreateJobData,
  EMPLOYER_JOB_SCOPE,
  EmployerDashboardSummary,
  EmployerJobOwner,
  JobPerformance,
  JobPerformanceSortByEnum,
} from '@/job/jobs/types';
import { JobSortByEnum } from '@/job/jobs/types/job-public';
import {
  JobApplicationStatusEnum,
  JobShowPayByEnum,
  JobStatusEnum,
} from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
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
    const queryBuilder = this.repository
      .createQueryBuilder('job')
      .where('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN });

    this.applyCommonJobFilters(queryBuilder, 'job', dto);
    const payBy = dto.payBy ?? JobShowPayByEnum.HOURLY;

    if (dto.search) {
      queryBuilder.andWhere('job.title ILIKE :title', {
        title: `%${dto.search}%`,
      });
    }

    if (dto.jobCategoryId) {
      queryBuilder.andWhere('job.jobCategoryId = :jobCategoryId', {
        jobCategoryId: dto.jobCategoryId,
      });
    }

    if (dto.contractType) {
      queryBuilder.andWhere('job.contractType IN (:...contractType)', {
        contractType: dto.contractType,
      });
    }

    if (dto.locationType) {
      queryBuilder.andWhere('job.locationType IN (:...locationType)', {
        locationType: dto.locationType,
      });
    }

    if (dto.postedDateAfter) {
      queryBuilder.andWhere('job.postedOn >= :postedDateAfter', {
        postedDateAfter: dto.postedDateAfter,
      });
    }

    if (dto.featured) {
      if (dto.featured === BooleanStatusEnum.TRUE) {
        queryBuilder.andWhere('job.featured = TRUE');
      } else if (dto.featured === BooleanStatusEnum.FALSE) {
        queryBuilder.andWhere('job.featured = FALSE');
      }
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    queryBuilder
      .setFindOptions({
        relations: {
          address: true,
        },
      })
      .addSelect('job.createdAt');

    const minSalary = dto.minSalary;
    const maxSalary = dto.maxSalary;
    const hasSalaryFilter = minSalary != null || maxSalary != null;

    if (hasSalaryFilter) {
      const oneYearWorkHoursCount = 1662;
      const isHourly = payBy === JobShowPayByEnum.HOURLY;

      // Convert the user's input into both units
      const toHourly = (v: number) =>
        isHourly ? v : v / oneYearWorkHoursCount;
      const toYearly = (v: number) =>
        isHourly ? v * oneYearWorkHoursCount : v;

      queryBuilder.andWhere(
        new Brackets((outer) => {
          outer
            // Hourly jobs, compared against hourly amounts
            .where(
              new Brackets((b) => {
                b.where('job.showPayBy = :hourlyPayBy', {
                  hourlyPayBy: JobShowPayByEnum.HOURLY,
                });
                if (minSalary != null) {
                  b.andWhere('job.minPay >= :minHourly', {
                    minHourly: toHourly(minSalary),
                  });
                }
                if (maxSalary != null) {
                  b.andWhere('job.maxPay <= :maxHourly', {
                    maxHourly: toHourly(maxSalary),
                  });
                }
              }),
            )
            // Annual jobs, compared against yearly amounts
            .orWhere(
              new Brackets((b) => {
                b.where('job.showPayBy = :annualPayBy', {
                  annualPayBy: JobShowPayByEnum.ANNUALLY,
                });
                if (minSalary != null) {
                  b.andWhere('job.minPay >= :minYearly', {
                    minYearly: toYearly(minSalary),
                  });
                }
                if (maxSalary != null) {
                  b.andWhere('job.maxPay <= :maxYearly', {
                    maxYearly: toYearly(maxSalary),
                  });
                }
              }),
            );
        }),
      );
    }

    if (dto.sortBy) {
      switch (dto.sortBy) {
        case JobSortByEnum.MOST_RECENT:
          queryBuilder.orderBy('job.createdAt', 'DESC');
          break;
        case JobSortByEnum.HIGH_TO_LOW_SALARY:
          queryBuilder
            .andWhere(
              new Brackets((b) =>
                b
                  .where('job.doNotDisclosePay = FALSE')
                  .orWhere('job.doNotDisclosePay IS NULL'),
              ),
            )
            .andWhere('job.maxPay IS NOT NULL')
            .orderBy('job.maxPay', 'DESC');
          break;
      }
    }

    // Group the user's preferred pay type first, as a secondary sort
    if (hasSalaryFilter) {
      queryBuilder.addOrderBy(
        'job.showPayBy',
        payBy === JobShowPayByEnum.HOURLY ? 'ASC' : 'DESC',
      );
    }

    return await queryBuilder.getManyAndCount();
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
        manager: {
          emails: true,
          mobiles: true,
        },
        staffManager: true,
        screeningQuestions: {
          jobScreeningQuestionType: true,
          options: true,
          idealAnswers: true,
        },
      },
    });
  }

  // Public, so only published (open) jobs are found.
  async findBySlug(slug: string) {
    return this.findDetail((queryBuilder) =>
      queryBuilder
        .where('job.slug = :slug', { slug })
        .andWhere('job.status = :openStatus', {
          openStatus: JobStatusEnum.OPEN,
        }),
    );
  }

  // Any status, for the employer's preview; ownership is checked by the caller.
  async findDetailById(jobId: string) {
    return this.findDetail((queryBuilder) =>
      queryBuilder.where('job.jobId = :jobId', { jobId }),
    );
  }

  private async findDetail(
    applyWhere: (queryBuilder: SelectQueryBuilder<JobEntity>) => void,
  ) {
    const queryBuilder = this.repository.createQueryBuilder('job');
    applyWhere(queryBuilder);

    const { entities, raw } = await queryBuilder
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

  // Matched on the contact or on any of its emails, since an application
  // submitted without signing in has no contactId.
  async hasContactApplied(jobId: string, contactId: string) {
    const queryBuilder = this.repository.manager.createQueryBuilder(
      JobApplicationEntity,
      'jobApplication',
    );

    const contactEmails = queryBuilder
      .subQuery()
      .select('LOWER(email.email)')
      .from(EmailEntity, 'email')
      .where('email.contactId = :contactId')
      .andWhere('email.deletedAt IS NULL')
      .getQuery();

    return queryBuilder
      .where('jobApplication.jobId = :jobId', { jobId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      })
      .andWhere(
        `(jobApplication.contactId = :contactId OR LOWER(jobApplication.email) IN ${contactEmails})`,
        { contactId },
      )
      .getExists();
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
      .andWhere('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN })
      .orderBy(distanceAlias, 'ASC')
      .take(limit);

    return queryBuilder.getMany();
  }

  // Newest jobs first, for showing the latest jobs of a category.
  async findLatestByJobCategory(jobCategoryId: string, limit: number = 10) {
    return this.repository
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.address', 'address')
      .leftJoinAndSelect('job.school', 'school')
      .addSelect('job.createdAt')
      .where('job.jobCategoryId = :jobCategoryId', { jobCategoryId })
      .andWhere('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN })
      .orderBy('job.createdAt', 'DESC')
      .take(limit)
      .getMany();
  }

  // Without the manager relations, which are admin-only.
  // Query builder + getOne() instead of findOne(): findOne adds LIMIT 1, which makes
  // TypeORM wrap the query in a distinctAlias subquery that breaks when ordering by
  // columns of a joined one-to-many relation.
  async findEmployerJobById(jobId: string) {
    return this.repository
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.category', 'category')
      .leftJoinAndSelect('job.profile', 'profile')
      .leftJoinAndSelect('job.address', 'address')
      .leftJoinAndSelect('job.screeningQuestions', 'screeningQuestion')
      .leftJoinAndSelect('screeningQuestion.options', 'option')
      .leftJoinAndSelect('screeningQuestion.idealAnswers', 'idealAnswer')
      .where('job.jobId = :jobId', { jobId })
      .orderBy('screeningQuestion.createdAt', 'ASC')
      .addOrderBy('option.createdAt', 'ASC')
      .getOne();
  }

  // Soft-deleted jobs are ignored, matching the partial unique slug index.
  async slugExists(slug: string) {
    return this.repository.exists({ where: { slug } });
  }

  async create(dto: CreateJobData): Promise<JobEntity> {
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

  // Active = open and not past expires_at; expiring soon = active and expiring
  // within expiringSoonDays (inclusive). Soft-deleted jobs/applications are excluded.
  async getEmployerDashboardSummary(
    owner: EmployerJobOwner,
    expiringSoonDays: number,
  ): Promise<EmployerDashboardSummary> {
    const jobCounts = await this.repository
      .createQueryBuilder('job')
      .select(
        `COUNT(*) FILTER (
          WHERE job.status = :openStatus
          AND (job.expiresAt IS NULL OR job.expiresAt >= CURRENT_DATE)
        )`,
        'activeJobs',
      )
      .addSelect(
        `COUNT(*) FILTER (
          WHERE job.status = :openStatus
          AND job.expiresAt >= CURRENT_DATE
          AND job.expiresAt <= CURRENT_DATE + CAST(:expiringSoonDays AS int)
        )`,
        'expiringSoon',
      )
      .where(EMPLOYER_JOB_SCOPE, owner)
      .setParameters({ openStatus: JobStatusEnum.OPEN, expiringSoonDays })
      .getRawOne<{ activeJobs: string; expiringSoon: string }>();

    const totalApplicants = await this.repository.manager
      .createQueryBuilder(JobApplicationEntity, 'jobApplication')
      .innerJoin('jobApplication.job', 'job')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      })
      .getCount();

    return {
      activeJobs: Number(jobCounts?.activeJobs ?? 0),
      totalApplicants,
      expiringSoon: Number(jobCounts?.expiringSoon ?? 0),
    };
  }

  // Applicants come from a LEFT JOIN grouped by job, so each job comes back
  // exactly once and jobs without applicants count 0. The draft condition
  // sits in the join so it doesn't drop those jobs. Draft applications are
  // not applicants.
  async findEmployerJobPerformance(
    owner: EmployerJobOwner,
    dto: FindJobPerformanceDto,
  ): Promise<[JobPerformance[], number]> {
    const queryBuilder = this.repository
      .createQueryBuilder('job')
      .where(EMPLOYER_JOB_SCOPE, owner);

    if (dto.search) {
      queryBuilder.andWhere('job.title ILIKE :title', {
        title: `%${dto.search}%`,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    const total = await queryBuilder.getCount();

    queryBuilder
      .leftJoin(
        'job.applications',
        'jobApplication',
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      )
      .select('job.jobId', 'jobId')
      .addSelect('job.title', 'title')
      .addSelect('job.slug', 'slug')
      .addSelect('job.status', 'status')
      .addSelect('job.postedOn', 'postedOn')
      .addSelect('job.expiresAt', 'expiresAt')
      .addSelect('COUNT(jobApplication.jobApplicationId)', 'totalApplicants')
      .groupBy('job.jobId');

    switch (dto.sortBy) {
      case JobPerformanceSortByEnum.MOST_APPLICANTS:
        queryBuilder.orderBy('"totalApplicants"', 'DESC');
        break;
      case JobPerformanceSortByEnum.EXPIRING_SOON:
        queryBuilder.orderBy('job.expiresAt', 'ASC', 'NULLS LAST');
        break;
    }

    // Newest first, also the tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('job.createdAt', 'DESC').addOrderBy('job.jobId');

    // paginate() sets skip/take, which getRawMany ignores once the query has
    // a join, so the same page maths goes through offset/limit instead.
    const limit = Math.min(
      Math.max(dto.limit || DEFAULT_PAGE_LIMIT, 0),
      MAX_PAGE_LIMIT,
    );
    const page = Math.max(dto.page || 0, 1);
    queryBuilder.offset((page - 1) * limit).limit(limit);

    const rows = await queryBuilder.getRawMany<
      Omit<JobPerformance, 'totalApplicants'> & { totalApplicants: string }
    >();

    return [
      rows.map((row) => ({
        ...row,
        totalApplicants: Number(row.totalApplicants),
      })),
      total,
    ];
  }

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
