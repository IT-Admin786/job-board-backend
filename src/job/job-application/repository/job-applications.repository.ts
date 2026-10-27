import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, EntityManager, In, Not, Repository } from 'typeorm';

import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import {
  CreateJobApplicationDto,
  FindJobApplicationDto,
  FindRecentApplicantsDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  AttachFilesFunction,
  CreateJobApplicationInput,
  FindOneJobApplication,
  JobApplicationConflictInput,
  JobApplicationStatusUpdate,
  RecentApplicant,
  RecentApplicantSortByEnum,
  SortOrderEnum,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '@/shared/constants';
import { createLocation, paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationRepository {
  constructor(
    @InjectRepository(JobApplicationEntity, 'postgres')
    private readonly repository: Repository<JobApplicationEntity>,
  ) {}

  async countApplicants(jobId: string) {
    return this.repository.count({
      where: {
        jobId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
    });
  }

  async findOne(input: FindOneJobApplication) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (input.ignoreId) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    if (input.jobApplicationId) {
      queryBuilder.andWhere(
        'jobApplication.jobApplicationId = :jobApplicationId',
        { jobApplicationId: input.jobApplicationId },
      );
    }

    if (input.jobId) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: input.jobId,
      });
    }

    if (input.email) {
      queryBuilder.andWhere('jobApplication.email = :email', {
        email: input.email,
      });
    }

    if (input.primaryMobile) {
      queryBuilder.andWhere('jobApplication.primaryMobile = :primaryMobile', {
        primaryMobile: input.primaryMobile,
      });
    }

    return queryBuilder.getOne();
  }

  async findConflicting(input: JobApplicationConflictInput) {
    if (!input.email && !input.primaryMobile) {
      return null;
    }

    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .where('jobApplication.jobId = :jobId', { jobId: input.jobId });

    if (input.ignoreId) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (input.email) {
          qb.orWhere('jobApplication.email = :email', { email: input.email });
        }

        if (input.primaryMobile) {
          qb.orWhere('jobApplication.primaryMobile = :primaryMobile', {
            primaryMobile: input.primaryMobile,
          });
        }
      }),
    );

    return queryBuilder.getOne();
  }

  // Submitted applications for one school's jobs. Every join is many-to-one
  // (application -> job -> manager), so rows can't multiply and no grouping
  // is needed. The manager is optional, hence the left join.
  async findRecentApplicants(
    schoolId: string,
    dto: FindRecentApplicantsDto,
  ): Promise<[RecentApplicant[], number]> {
    const candidateName = `NULLIF(CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName), '')`;

    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .innerJoin('jobApplication.job', 'job')
      .leftJoin('job.manager', 'manager')
      .where('job.schoolId = :schoolId', { schoolId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });

    if (dto.search) {
      queryBuilder.andWhere(`${candidateName} ILIKE :search`, {
        search: `%${dto.search}%`,
      });
    }

    if (dto.jobId) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('jobApplication.status = :status', {
        status: dto.status,
      });
    }

    const total = await queryBuilder.getCount();

    queryBuilder
      .select('jobApplication.jobApplicationId', 'jobApplicationId')
      .addSelect(candidateName, 'candidateName')
      .addSelect('job.jobId', 'jobId')
      .addSelect('job.title', 'jobTitle')
      .addSelect('jobApplication.appliedAt', 'applicationDate')
      .addSelect('jobApplication.status', 'currentStage')
      .addSelect('manager.contactId', 'assignedTeamMemberId')
      .addSelect(
        `NULLIF(CONCAT_WS(' ', manager.firstName, manager.lastName), '')`,
        'assignedTeamMember',
      );

    // Allowlisted sort columns; client input never reaches the SQL.
    const sortColumns: Record<RecentApplicantSortByEnum, string> = {
      [RecentApplicantSortByEnum.APPLICATION_DATE]: 'jobApplication.appliedAt',
      [RecentApplicantSortByEnum.CANDIDATE_NAME]: '"candidateName"',
      [RecentApplicantSortByEnum.JOB_TITLE]: 'job.title',
      // Enum order, which follows the application workflow.
      [RecentApplicantSortByEnum.CURRENT_STAGE]: 'jobApplication.status',
    };
    const sortBy = dto.sortBy ?? RecentApplicantSortByEnum.APPLICATION_DATE;

    queryBuilder.orderBy(
      sortColumns[sortBy],
      dto.sortOrder ?? SortOrderEnum.DESC,
      'NULLS LAST',
    );

    // Most recent first within ties, then the id so pages stay stable.
    if (sortBy !== RecentApplicantSortByEnum.APPLICATION_DATE) {
      queryBuilder.addOrderBy('jobApplication.appliedAt', 'DESC', 'NULLS LAST');
    }
    queryBuilder.addOrderBy('jobApplication.jobApplicationId', 'ASC');

    // paginate() sets skip/take, which getRawMany ignores once the query has
    // a join, so the same page maths goes through offset/limit instead.
    const limit = Math.min(
      Math.max(dto.limit || DEFAULT_PAGE_LIMIT, 0),
      MAX_PAGE_LIMIT,
    );
    const page = Math.max(dto.page || 0, 1);
    queryBuilder.offset((page - 1) * limit).limit(limit);

    return [await queryBuilder.getRawMany<RecentApplicant>(), total];
  }

  async findAll(dto: FindJobApplicationDto) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (dto.search) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere('jobApplication.firstName ILIKE :search', { search })
            .orWhere('jobApplication.middleName ILIKE :search', { search })
            .orWhere('jobApplication.lastName ILIKE :search', { search })
            .orWhere(
              `CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName) ILIKE :search`,
              { search },
            );
        }),
      );
    }

    if (dto.jobId) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (dto.contactId) {
      queryBuilder.andWhere('jobApplication.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('jobApplication.status = :status', {
        status: dto.status,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          job: true,
        },
      })
      .getManyAndCount();
  }

  async create(
    input: CreateJobApplicationInput,
  ): Promise<JobApplicationEntity> {
    const jobApplication = this.repository.create(input);
    return this.repository.save(jobApplication);
  }

  async createPublic(
    createDto: CreateJobApplicationDto,
    attachFiles: AttachFilesFunction,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity> {
    // Saved first - attachments need the generated jobApplicationId.
    const jobApplication = await this.repository.save(
      this.repository.create(createDto),
    );

    await attachFiles(jobApplication, resume, coverLetter);

    return this.repository.save(jobApplication);
  }

  async updatePublic(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    attachFiles: AttachFilesFunction,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity | undefined> {
    const { address, ...restOfDto } = dto;

    const foundJobApplication = await this.repository.findOne({
      where: {
        jobApplicationId,
      },
      relations: {
        address: true,
      },
    });

    if (!foundJobApplication) {
      return undefined;
    }

    const jobApplication = this.repository.merge(
      foundJobApplication,
      restOfDto,
    );

    const addressRepository = this.repository.manager.getRepository(
      JobApplicationAddressEntity,
    );
    if (address) {
      if (jobApplication.address) {
        const { latitude, longitude, ...restOfAddress } = address;

        const location = createLocation(latitude, longitude);

        await addressRepository.update(
          { jobApplicationId },
          {
            ...restOfAddress,
            location,
          },
        );
      } else {
        await addressRepository.insert({
          ...address,
          jobApplicationId,
        });
      }
    }

    await attachFiles(jobApplication, resume, coverLetter);

    return await this.repository.save(jobApplication, { reload: true });
  }

  async findById(jobApplicationId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { jobApplicationId },
      relations: {
        job: true,
      },
      withDeleted,
    });
  }

  async updateStatus(
    jobApplicationId: string,
    dto: JobApplicationStatusUpdate,
  ) {
    return this.repository.update({ jobApplicationId }, dto);
  }

  // ====== Helper functions ======

  async runReplaceDuplicates(
    jobApplicationId: string,
    jobId: string,
    fields: UpdateCandidateFieldsInput,
  ): Promise<string[]> {
    return this.repository.manager.transaction(async (manager) => {
      const duplicateIds = await this.findDuplicateIdsForUpdate(manager, {
        jobId,
        ignoreId: jobApplicationId,
        email: fields.email,
        primaryMobile: fields.primaryMobile,
      });

      let removedAttachmentUrls: string[] = [];

      if (duplicateIds.length > 0) {
        const attachments = await manager.find(JobAttachmentEntity, {
          where: { jobApplicationId: In(duplicateIds) },
        });
        removedAttachmentUrls = attachments.map(
          (attachment) => attachment.attachmentUrl,
        );

        await manager.softDelete(JobAttachmentEntity, {
          jobApplicationId: In(duplicateIds),
        });
        await manager.softDelete(JobApplicationEntity, {
          jobApplicationId: In(duplicateIds),
        });
      }

      await manager.update(JobApplicationEntity, { jobApplicationId }, fields);

      return removedAttachmentUrls;
    });
  }

  // Missing email/mobile never match, so an application is only a
  // duplicate on a value both actually have. Rows are locked so a
  // concurrent upload waits rather than deleting them a second time.
  private async findDuplicateIdsForUpdate(
    manager: EntityManager,
    input: JobApplicationConflictInput,
  ): Promise<string[]> {
    if (!input.email && !input.primaryMobile) {
      return [];
    }

    const duplicates = await manager
      .createQueryBuilder(JobApplicationEntity, 'jobApplication')
      .select('jobApplication.jobApplicationId')
      .where('jobApplication.jobId = :jobId', { jobId: input.jobId })
      .andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      })
      .andWhere(
        new Brackets((qb) => {
          if (input.email) {
            qb.orWhere('jobApplication.email = :email', {
              email: input.email,
            });
          }

          if (input.primaryMobile) {
            qb.orWhere('jobApplication.primaryMobile = :primaryMobile', {
              primaryMobile: input.primaryMobile,
            });
          }
        }),
      )
      .setLock('pessimistic_write')
      .getMany();

    return duplicates.map((duplicate) => duplicate.jobApplicationId);
  }
}
