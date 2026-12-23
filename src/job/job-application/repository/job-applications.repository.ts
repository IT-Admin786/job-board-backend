import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  EntityManager,
  In,
  IsNull,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';

import { ContactDocumentEntity } from '@/auth/contact-documents/entity';
import { ContactEmploymentHistoryEntity } from '@/auth/contact-employment-histories/entity';
import { ContactEntity } from '@/auth/contacts/entity';
import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import { JobApplicationQuestionAnswerEntity } from '@/job/job-application-question-answers/entity';
import {
  CreateJobApplicationDto,
  FindApplicantDocumentsDto,
  FindApplicantFilterCountsDto,
  FindApplicantLocationsDto,
  FindApplicantNavigationDto,
  FindApplicantsDto,
  FindCandidateApplicationsDto,
  FindJobApplicationDto,
  FindRecentApplicantsDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  ApplicantFilterCountRow,
  ApplicantFilterCountRows,
  ApplicantLocationRow,
  ApplicantNavigation,
  ApplicantNavigationRow,
  ApplicantSortByEnum,
  ApplicationDateFilterEnum,
  ApplicationFile,
  AttachFilesFunction,
  CandidateApplicationStatusCountRow,
  CheckIsDraftFunction,
  CreateJobApplicationInput,
  DraftUpdateAttachments,
  DraftUpdateResult,
  FindOneJobApplication,
  JobApplicationConflictInput,
  JobApplicationStatusUpdate,
  JobApplicationSubmission,
  RecentApplicantSortByEnum,
  SortOrderEnum,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { CreateJobAttachmentInput } from '@/job/job-attachments/types';
import { EMPLOYER_JOB_SCOPE, EmployerJobOwner } from '@/job/jobs/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { createLocation, hasValue, paginate } from '@/shared/utils';

// Strips the whitespace JavaScript's trim() does (the request DTO trims the
// location that way); Postgres TRIM() only strips spaces. Shared by the
// location filter and its options so both normalize stored values alike.
const JS_WHITESPACE =
  '[\\s\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]';
const trimmedLocation = (column: string) =>
  `REGEXP_REPLACE(${column}, '^${JS_WHITESPACE}+|${JS_WHITESPACE}+$', '', 'g')`;

// Start of each application date window; ANY has none. Allowlisted, so
// client input never reaches the SQL.
const APPLICATION_DATE_SINCE: Record<ApplicationDateFilterEnum, string | null> =
  {
    [ApplicationDateFilterEnum.ANY]: null,
    [ApplicationDateFilterEnum.LAST_3_DAYS]: "NOW() - INTERVAL '3 days'",
    [ApplicationDateFilterEnum.LAST_7_DAYS]: "NOW() - INTERVAL '7 days'",
    [ApplicationDateFilterEnum.LAST_14_DAYS]: "NOW() - INTERVAL '14 days'",
    [ApplicationDateFilterEnum.LAST_30_DAYS]: "NOW() - INTERVAL '30 days'",
  };

// The location filter and its options use the applicant's city only.
const APPLICANT_CITY = `NULLIF(${trimmedLocation('jobApplication.city')}, '')`;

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

  // For the public apply responses, which return the attachment URLs.
  // 'query' loads each collection separately: joining educations,
  // employment histories and certifications together would return the
  // product of their sizes as rows.
  async findByIdWithAttachments(jobApplicationId: string) {
    return this.repository.findOne({
      where: { jobApplicationId },
      relationLoadStrategy: 'query',
      relations: {
        resume: true,
        coverLetter: true,
        educations: true,
        address: true,
        employmentHistories: true,
        certifications: true,
      },
    });
  }

  async findOne(input: FindOneJobApplication) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (hasValue(input.ignoreId)) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    if (hasValue(input.jobApplicationId)) {
      queryBuilder.andWhere(
        'jobApplication.jobApplicationId = :jobApplicationId',
        { jobApplicationId: input.jobApplicationId },
      );
    }

    if (hasValue(input.jobId)) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: input.jobId,
      });
    }

    if (hasValue(input.email)) {
      queryBuilder.andWhere('jobApplication.email = :email', {
        email: input.email,
      });
    }

    if (hasValue(input.primaryMobile)) {
      queryBuilder.andWhere('jobApplication.primaryMobile = :primaryMobile', {
        primaryMobile: input.primaryMobile,
      });
    }

    return queryBuilder.getOne();
  }

  async findConflicting(input: JobApplicationConflictInput) {
    if (!hasValue(input.email) && !hasValue(input.primaryMobile)) {
      return null;
    }

    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .where('jobApplication.jobId = :jobId', { jobId: input.jobId });

    if (hasValue(input.ignoreId)) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (hasValue(input.email)) {
          qb.orWhere('jobApplication.email = :email', { email: input.email });
        }

        if (hasValue(input.primaryMobile)) {
          qb.orWhere('jobApplication.primaryMobile = :primaryMobile', {
            primaryMobile: input.primaryMobile,
          });
        }
      }),
    );

    return queryBuilder.getOne();
  }

  // Submitted applications for the employer's jobs. The job join is
  // many-to-one, so rows can't multiply.
  async findRecentApplicants(
    owner: EmployerJobOwner,
    dto: FindRecentApplicantsDto,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .innerJoinAndSelect('jobApplication.job', 'job')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });

    if (hasValue(dto.search)) {
      queryBuilder.andWhere(
        `CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName) ILIKE :search`,
        { search: `%${dto.search}%` },
      );
    }

    if (hasValue(dto.jobId)) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (hasValue(dto.status)) {
      queryBuilder.andWhere('jobApplication.status = :status', {
        status: dto.status,
      });
    }

    // Allowlisted sort columns; client input never reaches the SQL. The
    // candidate name sorts by its parts (first, then middle, then last), not
    // the joined display name: with joins, skip/take pagination can only
    // order by real columns, not expressions.
    const sortColumns: Record<RecentApplicantSortByEnum, string[]> = {
      [RecentApplicantSortByEnum.APPLICATION_DATE]: [
        'jobApplication.appliedAt',
      ],
      [RecentApplicantSortByEnum.CANDIDATE_NAME]: [
        'jobApplication.firstName',
        'jobApplication.middleName',
        'jobApplication.lastName',
      ],
      [RecentApplicantSortByEnum.JOB_TITLE]: ['job.title'],
      // A Postgres enum sorts in declaration order (draft, applied,
      // shortlisted, hired, rejected), which is the workflow order.
      [RecentApplicantSortByEnum.CURRENT_STAGE]: ['jobApplication.status'],
    };
    const sortOrder = dto.sortOrder ?? SortOrderEnum.DESC;

    for (const column of sortColumns[
      dto.sortBy ?? RecentApplicantSortByEnum.APPLICATION_DATE
    ]) {
      queryBuilder.addOrderBy(column, sortOrder, 'NULLS LAST');
    }
    // Unique tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('jobApplication.jobApplicationId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Submitted applications for the employer's jobs. The job join is
  // many-to-one, so rows can't multiply.
  async findApplicants(
    owner: EmployerJobOwner,
    dto: FindApplicantsDto,
  ): Promise<[JobApplicationEntity[], number]> {
    // The scope's inner job join is selected so each applicant has its job.
    const queryBuilder = this.createApplicantsQuery(owner, dto).addSelect(
      'job',
    );
    const sortOrder = dto.sortOrder ?? SortOrderEnum.DESC;

    for (const column of this.getApplicantSortColumns(dto.sortBy)) {
      queryBuilder.addOrderBy(
        `jobApplication.${column}`,
        sortOrder,
        'NULLS LAST',
      );
    }
    // Unique tie-breaker so pages stay stable.
    queryBuilder.addOrderBy('jobApplication.jobApplicationId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Previous/next applicant around jobApplicationId in the list findApplicants
  // returns for the same filters and sort. Neighbours are null when the
  // applicant doesn't match the filters.
  async findApplicantNavigation(
    owner: EmployerJobOwner,
    jobApplicationId: string,
    dto: FindApplicantNavigationDto,
  ): Promise<ApplicantNavigation> {
    const filtered = this.createApplicantsQuery(owner, dto);
    const sortOrder = dto.sortOrder ?? SortOrderEnum.DESC;
    const column = (propertyName: string) => {
      const metadata =
        this.repository.metadata.findColumnWithPropertyName(propertyName);

      if (metadata === undefined) {
        throw new Error(`Unknown job-application column: ${propertyName}`);
      }

      return `${filtered.escape('jobApplication')}.${filtered.escape(metadata.databaseName)}`;
    };
    // Mirrors findApplicants' ORDER BY, including the tie-breaker. Only
    // allowlisted columns and the enum sort order reach the SQL.
    const orderBy = [
      ...this.getApplicantSortColumns(dto.sortBy).map(
        (name) => `${column(name)} ${sortOrder} NULLS LAST`,
      ),
      `${column('jobApplicationId')} ASC`,
    ].join(', ');
    const id = column('jobApplicationId');

    filtered
      .select(id, 'id')
      .addSelect(`LAG(${id}) OVER (ORDER BY ${orderBy})`, 'previous_id')
      .addSelect(`LEAD(${id}) OVER (ORDER BY ${orderBy})`, 'next_id')
      .addSelect(`ROW_NUMBER() OVER (ORDER BY ${orderBy})`, 'position')
      .addSelect('COUNT(*) OVER ()', 'total');

    const row = await this.repository.manager
      .createQueryBuilder()
      .select('ranked.previous_id', 'previousId')
      .addSelect('ranked.next_id', 'nextId')
      .addSelect('ranked.position', 'position')
      .addSelect('ranked.total', 'total')
      .from(`(${filtered.getQuery()})`, 'ranked')
      .where('ranked.id = :jobApplicationId', { jobApplicationId })
      .setParameters(filtered.getParameters())
      .getRawOne<ApplicantNavigationRow>();

    if (row != null) {
      return {
        previousJobApplicationId: row.previousId,
        nextJobApplicationId: row.nextId,
        position: Number(row.position),
        total: Number(row.total),
      };
    }

    // Not in the filtered list: still report how many match.
    return {
      previousJobApplicationId: null,
      nextJobApplicationId: null,
      position: null,
      total: await this.createApplicantsQuery(owner, dto).getCount(),
    };
  }

  // Location filter options: applicant cities, de-duplicated ignoring case,
  // alphabetical. Same scope as the applicants list, so other employers'
  // jobs and drafts are excluded; applicants without a city are left out.
  async findApplicantLocations(
    owner: EmployerJobOwner,
    dto: FindApplicantLocationsDto,
  ): Promise<ApplicantLocationRow[]> {
    // One row per city, ignoring case, with its number of applicants.
    return this.createApplicantsQuery(owner, { jobId: dto.jobId })
      .select(`MIN(${APPLICANT_CITY})`, 'city')
      .addSelect('COUNT(*)', 'count')
      .andWhere(`${APPLICANT_CITY} IS NOT NULL`)
      .groupBy(`LOWER(${APPLICANT_CITY})`)
      .orderBy(`LOWER(${APPLICANT_CITY})`, 'ASC')
      .getRawMany<ApplicantLocationRow>();
  }

  // Applicant counts per filter option. Each facet applies every other
  // filter but its own, so an option's count is what the list shows once it
  // is selected. Rows with no value are left out; count is a bigint string.
  async countApplicantFilterOptions(
    owner: EmployerJobOwner,
    dto: FindApplicantFilterCountsDto,
  ): Promise<ApplicantFilterCountRows> {
    const countBy = <T>(
      exclude: keyof FindApplicantFilterCountsDto,
      value: string,
      group: string,
    ) =>
      this.createApplicantsQuery(owner, { ...dto, [exclude]: undefined })
        .select(value, 'value')
        .addSelect('COUNT(*)', 'count')
        .andWhere(`${group} IS NOT NULL`)
        .groupBy(group)
        .orderBy(group, 'ASC')
        .getRawMany<ApplicantFilterCountRow<T>>();

    const [
      stage,
      isAuthorizedToWork,
      willingToRelocate,
      location,
      applicationDate,
    ] = await Promise.all([
      countBy<JobApplicationStatusEnum>(
        'stage',
        'jobApplication.status',
        'jobApplication.status',
      ),
      countBy<boolean>(
        'isAuthorizedToWork',
        'jobApplication.isAuthorizedToWork',
        'jobApplication.isAuthorizedToWork',
      ),
      countBy<boolean>(
        'willingToRelocate',
        'jobApplication.willingToRelocate',
        'jobApplication.willingToRelocate',
      ),
      this.countLocationOptions(owner, { ...dto, location: undefined }),
      this.countApplicationDateOptions(owner, {
        ...dto,
        applicationDate: undefined,
      }),
    ]);

    return {
      stage,
      isAuthorizedToWork,
      willingToRelocate,
      location,
      applicationDate,
    };
  }

  // Application date option counts, every option in one query: each counts
  // the applicants applied within its window (ANY counts all of them).
  private async countApplicationDateOptions(
    owner: EmployerJobOwner,
    dto: FindApplicantFilterCountsDto,
  ): Promise<ApplicantFilterCountRow<ApplicationDateFilterEnum>[]> {
    const options = Object.values(ApplicationDateFilterEnum);
    const queryBuilder = this.createApplicantsQuery(owner, dto).select([]);

    for (const option of options) {
      const since = APPLICATION_DATE_SINCE[option];
      queryBuilder.addSelect(
        since === null
          ? 'COUNT(*)'
          : `COUNT(*) FILTER (WHERE jobApplication.appliedAt >= ${since})`,
        option,
      );
    }

    const row =
      await queryBuilder.getRawOne<Record<ApplicationDateFilterEnum, string>>();

    return options.map((value) => ({ value, count: row?.[value] ?? '0' }));
  }

  // Location option counts: one per city of the applicants matching the
  // other filters, ignoring case, alphabetical - the same match as the
  // list's location filter.
  private countLocationOptions(
    owner: EmployerJobOwner,
    dto: FindApplicantFilterCountsDto,
  ): Promise<ApplicantFilterCountRow<string>[]> {
    return this.createApplicantsQuery(owner, dto)
      .select(`MIN(${APPLICANT_CITY})`, 'value')
      .addSelect('COUNT(*)', 'count')
      .andWhere(`${APPLICANT_CITY} IS NOT NULL`)
      .groupBy(`LOWER(${APPLICANT_CITY})`)
      .orderBy(`LOWER(${APPLICANT_CITY})`, 'ASC')
      .getRawMany<ApplicantFilterCountRow<string>>();
  }

  // Allowlisted sort columns (property names); client input never reaches
  // the SQL. See findRecentApplicants for why names sort by their parts.
  private getApplicantSortColumns(sortBy?: ApplicantSortByEnum): string[] {
    const sortColumns: Record<ApplicantSortByEnum, string[]> = {
      [ApplicantSortByEnum.APPLICATION_DATE]: ['appliedAt'],
      [ApplicantSortByEnum.CANDIDATE_NAME]: [
        'firstName',
        'middleName',
        'lastName',
      ],
      [ApplicantSortByEnum.EXPERIENCE]: ['yearsOfExperience'],
      [ApplicantSortByEnum.CURRENT_STAGE]: ['status'],
    };

    return sortColumns[sortBy ?? ApplicantSortByEnum.APPLICATION_DATE];
  }

  // Submitted applications for the employer's jobs matching the applicant
  // filters; shared by the list and the candidate navigation.
  private createApplicantsQuery(
    owner: EmployerJobOwner,
    dto: FindApplicantNavigationDto,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .innerJoin('jobApplication.job', 'job')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });

    if (hasValue(dto.search)) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere(
            `CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName) ILIKE :search`,
            { search },
          ).orWhere('jobApplication.email ILIKE :search', { search });
        }),
      );
    }

    if (hasValue(dto.jobId)) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (hasValue(dto.stage)) {
      queryBuilder.andWhere('jobApplication.status = :stage', {
        stage: dto.stage,
      });
    }

    // Whole-value city match, so "Austin" doesn't also match "Austintown".
    const location = dto.location?.trim();

    if (hasValue(location)) {
      queryBuilder.andWhere(`LOWER(${APPLICANT_CITY}) = LOWER(:location)`, {
        location,
      });
    }

    const applicationDateSince = hasValue(dto.applicationDate)
      ? APPLICATION_DATE_SINCE[dto.applicationDate]
      : null;

    if (applicationDateSince !== null) {
      queryBuilder.andWhere(
        `jobApplication.appliedAt >= ${applicationDateSince}`,
      );
    }

    // Whole days: dateTo includes every application made on that day.
    if (hasValue(dto.dateFrom)) {
      queryBuilder.andWhere(
        'jobApplication.appliedAt >= CAST(:dateFrom AS date)',
        { dateFrom: dto.dateFrom },
      );
    }

    if (hasValue(dto.dateTo)) {
      queryBuilder.andWhere(
        'jobApplication.appliedAt < CAST(:dateTo AS date) + 1',
        { dateTo: dto.dateTo },
      );
    }

    this.applyProfileFilters(queryBuilder, dto);

    return queryBuilder;
  }

  // Filters on the candidate profile fields of the applicant filter panel.
  private applyProfileFilters(
    queryBuilder: SelectQueryBuilder<JobApplicationEntity>,
    dto: FindApplicantNavigationDto,
  ) {
    if (dto.isAuthorizedToWork !== undefined) {
      queryBuilder.andWhere(
        'jobApplication.isAuthorizedToWork = :isAuthorizedToWork',
        { isAuthorizedToWork: dto.isAuthorizedToWork },
      );
    }

    if (dto.willingToRelocate !== undefined) {
      queryBuilder.andWhere(
        'jobApplication.willingToRelocate = :willingToRelocate',
        { willingToRelocate: dto.willingToRelocate },
      );
    }

    if (dto.minYearsOfExperience !== undefined) {
      queryBuilder.andWhere(
        'jobApplication.yearsOfExperience >= :minYearsOfExperience',
        { minYearsOfExperience: dto.minYearsOfExperience },
      );
    }

    if (dto.maxYearsOfExperience !== undefined) {
      queryBuilder.andWhere(
        'jobApplication.yearsOfExperience <= :maxYearsOfExperience',
        { maxYearsOfExperience: dto.maxYearsOfExperience },
      );
    }

    // EXISTS keeps one row per application however many jobs match.
    if (dto.currentRole != null && dto.currentRole !== '') {
      queryBuilder.andWhere(
        (qb) =>
          `EXISTS ${qb
            .subQuery()
            .select('1')
            .from(ContactEmploymentHistoryEntity, 'currentJob')
            .where('currentJob.contactId = jobApplication.contactId')
            .andWhere('currentJob.currentlyWorking = true')
            .andWhere('currentJob.title ILIKE :currentRole')
            .getQuery()}`,
        { currentRole: `%${dto.currentRole}%` },
      );
    }
  }

  // Same job scope as findApplicants, with the current resume, cover letter
  // and certifications of each application.
  async findApplicantsWithDocuments(
    owner: EmployerJobOwner,
    dto: FindApplicantDocumentsDto,
  ): Promise<[JobApplicationEntity[], number]> {
    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .innerJoinAndSelect('jobApplication.job', 'job')
      // Only the current resume and cover letter; replaced uploads stay in
      // job_attachments but aren't the application's documents.
      .leftJoinAndSelect('jobApplication.resume', 'resume')
      .leftJoinAndSelect('jobApplication.coverLetter', 'coverLetter')
      // createdAt is select: false on BaseEntity; needed for uploadedAt.
      .addSelect(['resume.createdAt', 'coverLetter.createdAt'])
      .leftJoinAndSelect('jobApplication.certifications', 'certification')
      .leftJoinAndSelect('certification.areaType', 'certificationAreaType')
      .where(EMPLOYER_JOB_SCOPE, owner)
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });

    if (hasValue(dto.search)) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere(
            `CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName) ILIKE :search`,
            { search },
          ).orWhere('jobApplication.email ILIKE :search', { search });
        }),
      );
    }

    if (hasValue(dto.jobId)) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    queryBuilder
      .orderBy('jobApplication.appliedAt', 'DESC', 'NULLS LAST')
      // Unique tie-breaker so pages stay stable.
      .addOrderBy('jobApplication.jobApplicationId', 'ASC')
      .addOrderBy('certification.certificationArea', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // The candidate's own applications with their job, school and address,
  // newest first; drafts aren't applications yet.
  async findCandidateApplications(
    contactId: string,
    dto: FindCandidateApplicationsDto,
  ): Promise<[JobApplicationEntity[], number]> {
    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      // updatedAt is select: false on BaseEntity; the listing shows it as
      // "Last updated".
      .addSelect('jobApplication.updatedAt')
      .innerJoinAndSelect('jobApplication.job', 'job')
      .leftJoinAndSelect('job.school', 'school')
      .leftJoinAndSelect('job.address', 'address')
      .where('jobApplication.contactId = :contactId', { contactId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      });

    if (hasValue(dto.status)) {
      queryBuilder.andWhere('jobApplication.status = :status', {
        status: dto.status,
      });
    }

    if (hasValue(dto.search)) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere('job.title ILIKE :search', { search }).orWhere(
            'school.name ILIKE :search',
            { search },
          );
        }),
      );
    }

    queryBuilder
      .orderBy('jobApplication.appliedAt', 'DESC', 'NULLS LAST')
      // Unique tie-breaker so pages stay stable.
      .addOrderBy('jobApplication.jobApplicationId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // One of the candidate's own applications with its job, school, address
  // and current resume / cover letter. Attachments leave out the parsed
  // resume data, which can be large and isn't shown.
  async findCandidateApplicationDetails(
    contactId: string,
    jobApplicationId: string,
  ) {
    return this.repository
      .createQueryBuilder('jobApplication')
      .addSelect('jobApplication.updatedAt')
      .innerJoinAndSelect('jobApplication.job', 'job')
      .leftJoinAndSelect('job.school', 'school')
      .leftJoinAndSelect('job.address', 'address')
      .leftJoin('jobApplication.resume', 'resume')
      .addSelect([
        'resume.jobAttachmentId',
        'resume.name',
        'resume.attachmentUrl',
        'resume.mimeType',
        'resume.size',
        'resume.createdAt',
      ])
      .leftJoin('jobApplication.coverLetter', 'coverLetter')
      .addSelect([
        'coverLetter.jobAttachmentId',
        'coverLetter.name',
        'coverLetter.attachmentUrl',
        'coverLetter.mimeType',
        'coverLetter.size',
        'coverLetter.createdAt',
      ])
      .where('jobApplication.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .andWhere('jobApplication.contactId = :contactId', { contactId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      })
      .getOne();
  }

  // Just what findSimilar needs from the job of one of the candidate's own
  // applications: its id, category and location.
  async findCandidateApplicationJob(
    contactId: string,
    jobApplicationId: string,
  ) {
    const jobApplication = await this.repository
      .createQueryBuilder('jobApplication')
      .select('jobApplication.jobApplicationId')
      .innerJoin('jobApplication.job', 'job')
      .addSelect(['job.jobId', 'job.jobCategoryId'])
      .leftJoin('job.address', 'address')
      .addSelect(['address.addressId', 'address.location'])
      .where('jobApplication.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .andWhere('jobApplication.contactId = :contactId', { contactId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      })
      .getOne();

    return jobApplication?.job ?? null;
  }

  // Same scope as findCandidateApplications, counted per status for the
  // listing's tabs.
  async countCandidateApplicationsByStatus(
    contactId: string,
  ): Promise<CandidateApplicationStatusCountRow[]> {
    return this.repository
      .createQueryBuilder('jobApplication')
      .innerJoin('jobApplication.job', 'job')
      .select('jobApplication.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('jobApplication.contactId = :contactId', { contactId })
      .andWhere('jobApplication.status != :draftStatus', {
        draftStatus: JobApplicationStatusEnum.DRAFT,
      })
      .groupBy('jobApplication.status')
      .getRawMany<CandidateApplicationStatusCountRow>();
  }

  async findAll(dto: FindJobApplicationDto) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (hasValue(dto.search)) {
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

    if (hasValue(dto.jobId)) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (hasValue(dto.contactId)) {
      queryBuilder.andWhere('jobApplication.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (hasValue(dto.status)) {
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

  // contactId: the logged-in candidate, set by the service - never from the
  // request body.
  async createPublic(
    createDto: CreateJobApplicationDto & { contactId?: string },
    attachFiles: AttachFilesFunction,
    resume: ApplicationFile,
    coverLetter?: ApplicationFile,
  ): Promise<JobApplicationEntity> {
    // Saved first - attachments need the generated jobApplicationId.
    const jobApplication = await this.repository.save(
      this.repository.create(createDto),
    );

    await attachFiles(jobApplication, resume, coverLetter);

    return this.repository.save(jobApplication);
  }

  // Only an unlinked draft is linked: a submission, or a link to another
  // contact, that committed since the application was read is kept.
  // Returns whether it was linked.
  async setContactId(
    application: Pick<JobApplicationEntity, 'jobApplicationId'>,
    contact: Pick<ContactEntity, 'contactId'>,
  ): Promise<boolean> {
    const result = await this.repository.update(
      {
        jobApplicationId: application.jobApplicationId,
        status: JobApplicationStatusEnum.DRAFT,
        contactId: IsNull(),
      },
      { contactId: contact.contactId },
    );

    return (result.affected ?? 0) > 0;
  }

  // The row is locked from the draft check until the save commits, so a
  // concurrent submit() (an UPDATE) waits for it, and an update that starts
  // after a submission sees the submitted row and is rejected. Without the
  // lock, a copy read before a submission would save status = draft back.
  // for_no_key_update, the lock an UPDATE takes, still lets other requests
  // insert rows that reference the application.
  // With linkContact, an unlinked application is linked to the contact with
  // its email in the same transaction, so a concurrent submit waits for the
  // link and checks its owner against it.
  async updatePublic(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    attachments: DraftUpdateAttachments,
    checkIsDraft: CheckIsDraftFunction,
    linkContact = false,
  ): Promise<DraftUpdateResult | undefined> {
    const { address, ...restOfDto } = dto;

    return this.repository.manager.transaction(async (manager) => {
      // No relations: Postgres can't lock the nullable side of a join.
      const locked = await manager.findOne(JobApplicationEntity, {
        where: { jobApplicationId },
        lock: { mode: 'for_no_key_update' },
      });

      if (locked == null) {
        return undefined;
      }

      checkIsDraft(locked);

      const foundJobApplication = await manager.findOneOrFail(
        JobApplicationEntity,
        {
          where: { jobApplicationId },
          relations: { address: true },
        },
      );

      const jobApplication = manager.merge(
        JobApplicationEntity,
        foundJobApplication,
        restOfDto,
      );

      const addressRepository = manager.getRepository(
        JobApplicationAddressEntity,
      );
      if (address != null) {
        if (jobApplication.address != null) {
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

      const replacedAttachmentIds: string[] = [];
      if (attachments.resumeId !== undefined) {
        if (jobApplication.resumeId != null) {
          replacedAttachmentIds.push(jobApplication.resumeId);
        }
        jobApplication.resumeId = attachments.resumeId;
      }
      if (attachments.coverLetterId !== undefined) {
        if (jobApplication.coverLetterId != null) {
          replacedAttachmentIds.push(jobApplication.coverLetterId);
        }
        jobApplication.coverLetterId = attachments.coverLetterId;
      }

      const savedJobApplication = await manager.save(jobApplication, {
        reload: true,
      });
      const linkedContactId = linkContact
        ? await this.linkContactByEmail(manager, savedJobApplication)
        : null;

      return {
        jobApplication: savedJobApplication,
        replacedAttachmentIds,
        linkedContactId,
      };
    });
  }

  // Runs in updatePublic's transaction, on the locked draft, so it can't
  // have been submitted or linked meanwhile. Returns the linked contact's id,
  // or null when it was already linked or no contact has its email.
  private async linkContactByEmail(
    manager: EntityManager,
    jobApplication: JobApplicationEntity,
  ) {
    if (jobApplication.contactId !== null || !hasValue(jobApplication.email)) {
      return null;
    }

    const contact = await manager
      .getRepository(ContactEntity)
      .createQueryBuilder('contact')
      .select('contact.contactId')
      .innerJoin('contact.emails', 'email', 'email.email = :email', {
        email: jobApplication.email,
      })
      .getOne();

    if (contact === null) {
      return null;
    }

    await manager.update(
      JobApplicationEntity,
      { jobApplicationId: jobApplication.jobApplicationId },
      { contactId: contact.contactId },
    );
    jobApplication.contactId = contact.contactId;

    return contact.contactId;
  }

  async findApplicantDetails(
    owner: EmployerJobOwner,
    jobApplicationId: string,
  ) {
    return (
      this.repository
        .createQueryBuilder('jobApplication')
        .innerJoinAndSelect('jobApplication.job', 'job')
        .leftJoinAndSelect('jobApplication.contact', 'contact')
        .leftJoinAndSelect('contact.employmentHistories', 'employmentHistory')
        .leftJoinAndSelect('contact.educations', 'education')
        .leftJoinAndSelect('jobApplication.reviewer', 'reviewer')
        .leftJoinAndSelect('jobApplication.resume', 'resume')
        .leftJoinAndSelect('jobApplication.coverLetter', 'coverLetter')
        .where('jobApplication.jobApplicationId = :jobApplicationId', {
          jobApplicationId,
        })
        .andWhere(EMPLOYER_JOB_SCOPE, owner)
        .andWhere('jobApplication.status != :draftStatus', {
          draftStatus: JobApplicationStatusEnum.DRAFT,
        })
        // Most recent work and education first.
        .orderBy('employmentHistory.fromDate', 'DESC', 'NULLS LAST')
        .addOrderBy('education.graduationDate', 'DESC', 'NULLS FIRST')
        .getOne()
    );
  }

  // For the checks before a change (status, ownership, draft, job scope),
  // which only read the application's own columns and its job.
  async findById(jobApplicationId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { jobApplicationId },
      relations: { job: true },
      withDeleted,
    });
  }

  // For responses that return the application with its details. 'query'
  // loads each collection separately, as in findByIdWithAttachments.
  async findDetailsById(jobApplicationId: string) {
    return this.repository.findOne({
      where: { jobApplicationId },
      relationLoadStrategy: 'query',
      relations: {
        job: true,
        educations: true,
        employmentHistories: true,
        certifications: true,
        address: true,
      },
    });
  }

  // Creates the attachment and makes it the application's current resume in
  // one transaction, so a failed link never leaves an orphaned attachment.
  async createResume(
    input: CreateJobAttachmentInput,
  ): Promise<JobAttachmentEntity> {
    return this.repository.manager.transaction(async (manager) => {
      const attachment = await manager.save(
        manager.create(JobAttachmentEntity, input),
      );

      await manager.update(
        JobApplicationEntity,
        { jobApplicationId: input.jobApplicationId },
        { resumeId: attachment.jobAttachmentId },
      );

      return attachment;
    });
  }

  // Only a draft is submitted, checked in the same statement as the update,
  // so of two overlapping submissions only one changes the row: the other
  // waits for its row lock, then finds it no longer a draft. Returns whether
  // this call submitted it.
  // contactId, when given, is checked in the same update, so an application
  // relinked to another contact since the owner check isn't submitted.
  // inTransaction runs only once the update changed the row, in the same
  // transaction: throwing rolls the submit back with it.
  async submit(
    jobApplicationId: string,
    submission: JobApplicationSubmission,
    contactId?: string,
    inTransaction?: (manager: EntityManager) => Promise<unknown>,
  ): Promise<boolean> {
    return this.repository.manager.transaction(async (manager) => {
      const result = await manager.update(
        JobApplicationEntity,
        {
          jobApplicationId,
          status: JobApplicationStatusEnum.DRAFT,
          ...(contactId !== undefined && { contactId }),
        },
        submission,
      );

      if ((result.affected ?? 0) === 0) {
        return false;
      }

      await inTransaction?.(manager);

      return true;
    });
  }

  async updateStatus(
    jobApplicationId: string,
    dto: JobApplicationStatusUpdate,
  ) {
    return this.repository.update({ jobApplicationId }, dto);
  }

  // Screening answers submitted with the application.
  async findQuestionAnswers(jobApplicationId: string) {
    return this.repository.manager.find(JobApplicationQuestionAnswerEntity, {
      where: { jobApplicationId },
    });
  }

  // ====== Helper functions ======

  // Profile documents are attached by reusing their stored file, so a URL
  // still referenced by another attachment or a contact document (soft
  // deleted ones keep their file) must not be deleted from storage.
  private async withoutSharedFiles(
    manager: EntityManager,
    urls: string[],
  ): Promise<string[]> {
    if (urls.length === 0) {
      return urls;
    }

    const [attachments, documents] = await Promise.all([
      manager.find(JobAttachmentEntity, {
        select: { attachmentUrl: true },
        where: { attachmentUrl: In(urls) },
      }),
      manager.find(ContactDocumentEntity, {
        select: { fileUrl: true },
        where: { fileUrl: In(urls) },
        withDeleted: true,
      }),
    ]);
    const shared = new Set([
      ...attachments.map((attachment) => attachment.attachmentUrl),
      ...documents.map((document) => document.fileUrl),
    ]);

    return urls.filter((url) => !shared.has(url));
  }

  // Soft deletes the application and its attachments, and returns the
  // attachment URLs no other record still uses, for the caller to delete
  // from storage.
  async removeWithAttachments(jobApplicationId: string): Promise<string[]> {
    return this.repository.manager.transaction(async (manager) => {
      const attachments = await manager.find(JobAttachmentEntity, {
        where: { jobApplicationId },
      });

      await manager.softDelete(JobAttachmentEntity, { jobApplicationId });
      await manager.softDelete(JobApplicationEntity, { jobApplicationId });

      return this.withoutSharedFiles(
        manager,
        attachments.map((attachment) => attachment.attachmentUrl),
      );
    });
  }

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

        removedAttachmentUrls = await this.withoutSharedFiles(
          manager,
          removedAttachmentUrls,
        );
      }

      const { educations, employmentHistories, ...columns } = fields;

      if (Object.keys(columns).length > 0) {
        await manager.update(
          JobApplicationEntity,
          { jobApplicationId },
          columns,
        );
      }

      // Saved through the application's relations, which cascade the new
      // rows. The draft has none yet, so nothing is replaced.
      if (educations != null || employmentHistories != null) {
        await manager.save(JobApplicationEntity, {
          jobApplicationId,
          educations: educations ?? undefined,
          employmentHistories: employmentHistories ?? undefined,
        });
      }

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
    if (!hasValue(input.email) && !hasValue(input.primaryMobile)) {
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
          if (hasValue(input.email)) {
            qb.orWhere('jobApplication.email = :email', {
              email: input.email,
            });
          }

          if (hasValue(input.primaryMobile)) {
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
