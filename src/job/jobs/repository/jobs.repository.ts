import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, Repository, SelectQueryBuilder } from 'typeorm';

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
  EmployerActiveJob,
  EmployerDashboardSummary,
  EmployerJobOwner,
  EmployerRecruitingStats,
  FindApplicationsForJobDto,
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

const JOB_UNVERIFIED_SCHOOL_FILTER = new Brackets((qb) =>
  qb.andWhere('job.schoolId IS NULL OR school.verifiedAt IS NOT NULL'),
);

// Open and not past its expiry date. Takes :openStatus as a parameter.
const ACTIVE_JOB_CONDITION =
  '(job.status = :openStatus AND (job.expiresAt IS NULL OR job.expiresAt >= CURRENT_DATE))';

@Injectable()
export class JobRepository {
  constructor(
    @InjectRepository(JobEntity, 'postgres')
    private readonly repository: Repository<JobEntity>,
  ) {}

  async count(dto: FindJobDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (dto.schoolId != null) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    this.applyCommonJobFilters(queryBuilder, 'job', dto);

    if (dto.status != null) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    return queryBuilder.getCount();
  }

  async findAll(dto: FindJobDto) {
    const queryBuilder = this.repository.createQueryBuilder('job');

    if (dto.schoolId != null) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    this.applyCommonJobFilters(queryBuilder, 'job', dto);

    if (dto.status != null) {
      queryBuilder.andWhere('job.status = :status', { status: dto.status });
    }

    if (dto.jobProfileId != null) {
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
      .leftJoinAndSelect('job.school', 'school')
      .leftJoinAndSelect('job.address', 'address')
      .where('job.status = :openStatus', { openStatus: JobStatusEnum.OPEN })
      .andWhere(JOB_UNVERIFIED_SCHOOL_FILTER);

    this.applyCommonJobFilters(queryBuilder, 'job', dto);
    const payBy = dto.payBy ?? JobShowPayByEnum.HOURLY;

    if (dto.schoolId != null) {
      queryBuilder.andWhere('job.schoolId = :schoolId', {
        schoolId: dto.schoolId,
      });
    }

    if (dto.contractType != null) {
      queryBuilder.andWhere('job.contractType IN (:...contractType)', {
        contractType: dto.contractType,
      });
    }

    if (dto.locationType != null) {
      queryBuilder.andWhere('job.locationType IN (:...locationType)', {
        locationType: dto.locationType,
      });
    }

    if (dto.postedDateAfter != null) {
      queryBuilder.andWhere('job.postedOn >= :postedDateAfter', {
        postedDateAfter: dto.postedDateAfter,
      });
    }

    if (dto.featured != null) {
      if (dto.featured === BooleanStatusEnum.TRUE) {
        queryBuilder.andWhere('job.featured = TRUE');
      } else if (dto.featured === BooleanStatusEnum.FALSE) {
        queryBuilder.andWhere('job.featured = FALSE');
      }
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    queryBuilder.addSelect('job.createdAt');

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

    this.applyPublicJobSort(queryBuilder, dto.sortBy);

    // Group the user's preferred pay type first, as a secondary sort
    if (hasSalaryFilter) {
      queryBuilder.addOrderBy(
        'job.showPayBy',
        payBy === JobShowPayByEnum.HOURLY ? 'ASC' : 'DESC',
      );
    }

    return await queryBuilder.getManyAndCount();
  }

  private applyPublicJobSort(
    queryBuilder: SelectQueryBuilder<JobEntity>,
    sortBy?: JobSortByEnum,
  ) {
    switch (sortBy) {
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
      // No order of its own.
      case JobSortByEnum.MOST_RELEVANT:
      case undefined:
        break;
    }
  }

  async findById(jobId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: {
        jobId,
      },
      withDeleted,
      relations: {
        school: true,
        address: true,
        category: true,
        profile: true,
        manager: {
          emails: true,
          mobiles: true,
        },
        staffManager: true,
        screeningQuestions: {
          screeningQuestion: true,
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

    const job = entities.at(0);

    if (job === undefined) {
      return null;
    }

    const applicantsCountRaw = raw[0] as
      { applicantsCount: string } | undefined;

    return {
      ...job,
      applicantsCount: Number(applicantsCountRaw?.applicantsCount ?? 0),
    };
  }

  // Drafts aren't applications yet.
  async hasApplied(jobId: string, contactId: string) {
    return this.repository.manager.getRepository(JobApplicationEntity).exists({
      where: {
        jobId,
        contactId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
    });
  }

  async findSimilar(job: JobEntity, limit: number = 3) {
    // Typed as always set, but address_id is nullable, so it can be null.
    const address = job.address as AddressEntity | null;

    if (address?.location == null) {
      return [];
    }

    const [longitude, latitude] = address.location.coordinates;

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
      .andWhere(JOB_UNVERIFIED_SCHOOL_FILTER)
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
      .andWhere(JOB_UNVERIFIED_SCHOOL_FILTER)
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
      .leftJoinAndSelect('job.school', 'school')
      .leftJoinAndSelect('job.screeningQuestions', 'screeningQuestion')
      .leftJoinAndSelect('screeningQuestion.options', 'option')
      .leftJoinAndSelect('screeningQuestion.idealAnswers', 'idealAnswer')
      .where('job.jobId = :jobId', { jobId })
      .orderBy('screeningQuestion.createdAt', 'ASC')
      .addOrderBy('option.createdAt', 'ASC')
      .getOne();
  }

  async findJobApplicationsForEmployer(dto: FindApplicationsForJobDto) {
    const applicationRepository =
      this.repository.manager.getRepository(JobApplicationEntity);

    const queryBuilder =
      applicationRepository.createQueryBuilder('application');

    queryBuilder
      .where('application.jobId = :jobId', { jobId: dto.job.jobId })
      .andWhere('application.status <> :status', {
        status: JobApplicationStatusEnum.DRAFT,
      })
      .orderBy('application.appliedAt', 'DESC', 'NULLS LAST');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Soft-deleted jobs are ignored, matching the partial unique slug index.
  async slugExists(slug: string) {
    return this.repository.exists({ where: { slug } });
  }

  async create(dto: CreateJobData): Promise<JobEntity> {
    const newJobEntity = this.repository.create({
      ...dto,
      lastActivityAt: new Date(),
    });
    const newJob = await this.repository.save(newJobEntity);
    return (await this.findById(newJob.jobId)) ?? newJob;
  }

  async update(job: JobEntity, dto: UpdateJobDto) {
    this.repository.merge(job, dto, { lastActivityAt: new Date() });
    const updatedJob = await this.repository.save(job);

    const foundJob = await this.findById(updatedJob.jobId);

    if (foundJob == null) {
      throw new InternalServerErrorException();
    }

    return foundJob;
  }

  async delete(job: JobEntity) {
    job.deletedAt = new Date();
    job.lastActivityAt = job.deletedAt;
    return this.repository.save(job);
  }

  async restore(job: JobEntity) {
    job.deletedAt = null;
    job.lastActivityAt = new Date();
    return this.repository.save(job);
  }

  // For opening a job, which isn't an edit: updated_at is set to itself so
  // TypeORM doesn't bump it.
  async touchLastActivity(jobId: string) {
    await this.repository.update(
      { jobId },
      {
        lastActivityAt: new Date(),
        updatedAt: () => '"updated_at"',
      },
    );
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
      .select(`COUNT(*) FILTER (WHERE ${ACTIVE_JOB_CONDITION})`, 'activeJobs')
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

  // Draft applications are not applicants. Each hired applicant fills one
  // position.
  async getEmployerRecruitingStats(
    owner: EmployerJobOwner,
  ): Promise<EmployerRecruitingStats> {
    const activeJobs = await this.repository
      .createQueryBuilder('job')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere(ACTIVE_JOB_CONDITION, { openStatus: JobStatusEnum.OPEN })
      .getCount();

    const applicationCounts = await this.repository.manager
      .createQueryBuilder(JobApplicationEntity, 'jobApplication')
      .innerJoin('jobApplication.job', 'job')
      .select(
        'COUNT(*) FILTER (WHERE jobApplication.status != :draftStatus)',
        'totalApplicants',
      )
      .addSelect(
        'COUNT(*) FILTER (WHERE jobApplication.status = :hiredStatus)',
        'positionsFilled',
      )
      .where(EMPLOYER_JOB_SCOPE, owner)
      .setParameters({
        draftStatus: JobApplicationStatusEnum.DRAFT,
        hiredStatus: JobApplicationStatusEnum.HIRED,
      })
      .getRawOne<{ totalApplicants: string; positionsFilled: string }>();

    return {
      activeJobs,
      totalApplicants: Number(applicationCounts?.totalApplicants ?? 0),
      positionsFilled: Number(applicationCounts?.positionsFilled ?? 0),
    };
  }

  // Latest posted first. Rows are returned as Postgres gives them, so
  // totalApplicants is a string. postedOn is cast to text because pg turns a
  // raw date into a local-midnight Date, which can shift a day in JSON.
  async findEmployerRecentActiveJobs(owner: EmployerJobOwner, limit: number) {
    return this.repository
      .createQueryBuilder('job')
      .leftJoin('job.address', 'address')
      .leftJoin(
        'job.applications',
        'jobApplication',
        'jobApplication.status != :draftStatus',
        { draftStatus: JobApplicationStatusEnum.DRAFT },
      )
      .select('job.jobId', 'jobId')
      .addSelect('job.title', 'title')
      .addSelect('job.slug', 'slug')
      .addSelect('job.contractType', 'contractType')
      .addSelect('job.locationType', 'locationType')
      .addSelect('CAST(job.postedOn AS text)', 'postedOn')
      .addSelect('address.city', 'city')
      .addSelect('address.state', 'state')
      .addSelect('address.stateCode', 'stateCode')
      .addSelect('COUNT(jobApplication.jobApplicationId)', 'totalApplicants')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere(ACTIVE_JOB_CONDITION, { openStatus: JobStatusEnum.OPEN })
      .groupBy('job.jobId')
      .addGroupBy('address.addressId')
      .orderBy('job.postedOn', 'DESC', 'NULLS LAST')
      .addOrderBy('job.createdAt', 'DESC')
      .addOrderBy('job.jobId')
      .limit(limit)
      .getRawMany<EmployerActiveJob>();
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

    if (dto.search != null && dto.search !== '') {
      queryBuilder.andWhere('job.title ILIKE :title', {
        title: `%${dto.search}%`,
      });
    }

    if (dto.status != null) {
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
      .leftJoin('job.school', 'school')
      .select('job.jobId', 'jobId')
      .addSelect('job.title', 'title')
      .addSelect('job.slug', 'slug')
      .addSelect('job.status', 'status')
      .addSelect('job.postedOn', 'postedOn')
      .addSelect('job.expiresAt', 'expiresAt')
      .addSelect('job.lastActivityAt', 'lastActivityAt')
      .addSelect('school.schoolId', 'schoolId')
      .addSelect('school.verifiedAt', 'schoolVerifiedAt')
      .addSelect('COUNT(jobApplication.jobApplicationId)', 'totalApplicants')
      .addSelect('MAX(jobApplication.appliedAt)', 'lastAppliedAt')
      .groupBy('job.jobId')
      .addGroupBy('school.schoolId');

    switch (dto.sortBy) {
      case JobPerformanceSortByEnum.MOST_APPLICANTS:
        queryBuilder.orderBy('"totalApplicants"', 'DESC');
        break;
      case JobPerformanceSortByEnum.EXPIRING_SOON:
        queryBuilder.orderBy('job.expiresAt', 'ASC', 'NULLS LAST');
        break;
      case JobPerformanceSortByEnum.LAST_ACTIVITY:
        queryBuilder.orderBy('job.lastActivityAt', 'DESC', 'NULLS LAST');
        break;
      case JobPerformanceSortByEnum.LAST_APPLIED:
        queryBuilder.orderBy('"lastAppliedAt"', 'DESC', 'NULLS LAST');
        break;
      // The order added below.
      case JobPerformanceSortByEnum.MOST_RECENT:
      case undefined:
        break;
    }

    // Newest first, also the tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('job.createdAt', 'DESC').addOrderBy('job.jobId');

    // paginate() sets skip/take, which getRawMany ignores once the query has
    // a join, so the same page maths goes through offset/limit instead.
    const limit = Math.min(
      Math.max(
        dto.limit != null && dto.limit !== 0 ? dto.limit : DEFAULT_PAGE_LIMIT,
        0,
      ),
      MAX_PAGE_LIMIT,
    );
    const page = Math.max(dto.page ?? 0, 1);
    queryBuilder.offset((page - 1) * limit).limit(limit);

    const rows = await queryBuilder.getRawMany<
      Omit<JobPerformance, 'totalApplicants' | 'school'> & {
        totalApplicants: string;
        schoolId: string | null;
        schoolVerifiedAt: Date | null;
      }
    >();

    return [
      rows.map(({ schoolId, schoolVerifiedAt, totalApplicants, ...row }) => ({
        ...row,
        totalApplicants: Number(totalApplicants),
        school: schoolId != null ? { verifiedAt: schoolVerifiedAt } : null,
      })),
      total,
    ];
  }

  private applyCommonJobFilters(
    queryBuilder: SelectQueryBuilder<JobEntity>,
    alias: string,
    dto: FindJobPublicDto,
  ) {
    if (dto.search != null && dto.search !== '') {
      queryBuilder.andWhere(`${alias}.title ILIKE :title`, {
        title: `%${dto.search}%`,
      });
    }

    if (dto.jobCategoryId != null) {
      queryBuilder.andWhere(`${alias}.jobCategoryId  = :jobCategoryId`, {
        jobCategoryId: dto.jobCategoryId,
      });
    }

    if (dto.coordinates != null) {
      const hasAddressJoin = queryBuilder.expressionMap.aliases.some(
        (a) => a.name === 'address',
      );
      if (!hasAddressJoin) {
        queryBuilder.innerJoin(`${alias}.address`, 'address');
      }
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
