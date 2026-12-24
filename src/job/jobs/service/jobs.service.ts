import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import { slugify } from '@/database/utils/slugify';
import { env } from '@/env';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobProfilesService } from '@/job/job-profiles/service';
import {
  CreateJobDto,
  CreatePublicJobDto,
  FindJobDto,
  FindJobPerformanceDto,
  FindJobPublicDto,
  FindSimilarJobsDto,
  JobEmployerResponseDto,
  UpdateJobDto,
  UpdatePublicJobDto,
} from '@/job/jobs/dto';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import {
  CreateJobData,
  EmployerDashboardSummary,
  EmployerJobOwner,
  JobDetail,
  JobEmployer,
  JobPerformance,
} from '@/job/jobs/types';
import { getEmployerJobOwner, isEmployerJobOwner } from '@/job/jobs/utils';
import { JobStatusEnum } from '@/job/types';
import { CreateAddressDto } from '@/school/addresses/dto';
import { AddressesService } from '@/school/addresses/service';
import { SchoolsService } from '@/school/schools/service';
import {
  DEFAULT_IS_SCHOOL_REQUIRED_TO_POST_JOB,
  IS_SCHOOL_REQUIRED_TO_POST_JOB_CONFIG_KEY,
} from '@/shared/constants';
import { handleForeignKeyNotFound, safeDateFormat } from '@/shared/utils';

const RECENT_ACTIVE_JOBS_LIMIT = 5;

@Injectable()
export class JobsService {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly addressService: AddressesService,
    private readonly contactService: ContactsService,
    private readonly schoolService: SchoolsService,
    private readonly staffService: StaffsService,
    private readonly jobCategoryService: JobCategoriesService,
    private readonly jobProfileService: JobProfilesService,
    private readonly systemConfigsService: SystemConfigsService,
  ) {}

  async count(dto: FindJobDto) {
    return await this.jobRepository.count(dto);
  }

  // Covers the jobs of the employer's school and the jobs they posted
  // without a school.
  async getEmployerDashboardSummary(
    employer: ContactEntity,
  ): Promise<EmployerDashboardSummary> {
    const expiringSoonDays = await this.getExpiringSoonDays();

    return await this.jobRepository.getEmployerDashboardSummary(
      await this.getEmployerJobOwner(employer),
      expiringSoonDays,
    );
  }

  // Shown on the employer's profile page. An employer yet to set up a required
  // school gets no jobs, where getEmployerJobOwner() of this service throws.
  async getEmployerRecruitingOverview(employer: ContactEntity) {
    const owner = getEmployerJobOwner(
      employer,
      await this.isSchoolRequiredToPostJob(),
    );

    const [recentActiveJobs, stats] = await Promise.all([
      this.jobRepository.findEmployerRecentActiveJobs(
        owner,
        RECENT_ACTIVE_JOBS_LIMIT,
      ),
      this.jobRepository.getEmployerRecruitingStats(owner),
    ]);

    return { recentActiveJobs, stats };
  }

  // Scoped to the employer's jobs, same as the dashboard summary.
  async findEmployerJobPerformance(
    employer: ContactEntity,
    dto: FindJobPerformanceDto,
  ): Promise<{ data: JobPerformance[]; total: number }> {
    const [data, total] = await this.jobRepository.findEmployerJobPerformance(
      await this.getEmployerJobOwner(employer),
      dto,
    );

    return { data, total };
  }

  async findAll(dto: FindJobDto) {
    const [jobs, total] = await this.jobRepository.findAll(dto);

    return { data: jobs, total };
  }

  async findAllPublic(dto: FindJobPublicDto) {
    const [jobs, total] = await this.jobRepository.findAllPublic(dto);

    return { data: jobs, total };
  }

  async findById(jobId: string) {
    const job = await this.jobRepository.findById(jobId);

    if (job == null) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  // A job at a school staff haven't verified yet stays hidden from candidates.
  async findBySlugPublic(
    slug: string,
    candidate?: ContactEntity | null,
  ): Promise<JobDetail> {
    const job = await this.jobRepository.findBySlug(slug);
    if (job == null) {
      throw new NotFoundException('Job not found');
    }

    this.isJobPublicallyAvailable(job);

    const [similarJobs, isApplied] = await Promise.all([
      this.jobRepository.findSimilar(job),
      candidate != null
        ? this.jobRepository.hasApplied(job.jobId, candidate.contactId)
        : false,
    ]);

    return { ...job, similarJobs, isApplied };
  }

  async getStaticMapForJob(jobId: string) {
    const job = await this.findById(jobId);

    this.isJobPublicallyAvailable(job);

    const url = new URL(env.LOCATION_IQ_STATIC_MAP_URL);
    const searchParams = url.searchParams;

    const [longitude, latitude] = job.address.location?.coordinates ?? [];

    if (!(longitude !== undefined && latitude !== undefined)) {
      throw new NotFoundException('Location not found');
    }
    const coordinates = `${latitude},${longitude}`;

    const queries: Record<string, string> = {
      key: env.LOCATION_IQ_ACCESS_TOKEN,
      center: coordinates,
      zoom: '16',
      format: 'jpg',
      size: '800x600',
      markers: `icon:large-red-cutout|${coordinates}`,
    };

    Object.entries(queries).forEach(([key, value]) => {
      searchParams.set(key, value);
    });

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new BadGatewayException('Map could not be generated');
      }

      return {
        buffer: Buffer.from(await response.arrayBuffer()),
        contentType: response.headers.get('content-type') ?? 'image/jpeg',
      };
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }

      // fetch() or reading the body rejected: LocationIQ is unreachable or
      // dropped the connection.
      throw new BadGatewayException('Map could not be generated');
    }
  }

  // The job as candidates would see it, whatever its status, for its employer.
  async findEmployerJobPreview(
    employer: ContactEntity,
    jobId: string,
  ): Promise<JobDetail> {
    const job = await this.jobRepository.findDetailById(jobId);

    if (job == null || !(await this.isEmployerJob(employer, job))) {
      throw new NotFoundException('Job not found');
    }

    await this.jobRepository.touchLastActivity(jobId);

    const similarJobs = await this.jobRepository.findSimilar(job);

    return { ...job, similarJobs, isApplied: false };
  }

  async findSimilarJobs(job: JobEntity, dto: FindSimilarJobsDto) {
    const similarJobs = await this.jobRepository.findSimilar(job, dto.limit);

    return { data: similarJobs, total: similarJobs.length };
  }

  async findLatestByJobCategory(jobCategoryId: string, limit?: number) {
    return this.jobRepository.findLatestByJobCategory(jobCategoryId, limit);
  }

  async create(dto: CreateJobDto) {
    await handleForeignKeyNotFound(
      async () => await this.addressService.findById(dto.addressId),
      'Address not found',
    );

    await this.commonJobValidations(dto);

    return await this.jobRepository.create(dto);
  }

  // The job belongs to the employer's school and the employer manages it.
  // Without an address in the body, the job is placed at the school's address.
  // When IS_SCHOOL_REQUIRED_TO_POST_JOB is off, an employer without a school
  // either picks a school for the job (schoolId) or gives its address.
  async createForEmployer(
    employer: ContactEntity,
    dto: CreatePublicJobDto,
  ): Promise<{ message: string; job: JobEmployer }> {
    let message = `${dto.title} has been published and is live`;
    await this.checkEmployerSchool(
      employer,
      'Set up your school profile before posting a job',
    );

    const {
      address,
      useSchoolAddress,
      schoolId,
      status = JobStatusEnum.PENDING,
      ...rest
    } = dto;

    this.checkAddressChoice(address, useSchoolAddress, schoolId);
    this.checkPayRange(rest.minPay, rest.maxPay);

    const school = await this.findJobSchool(employer, schoolId);

    // A new address to create, or the id of the school's.
    const location = address ?? school?.addressId;

    if (location == null) {
      throw new BadRequestException('Add a location for the job');
    }
    if (school?.verifiedAt == null) {
      message = `${dto.title} is awaiting verification, before going live`;
    }

    const data: Omit<CreateJobData, 'addressId'> = {
      ...rest,
      jobCategoryId: await this.findProfileCategoryId(rest.jobProfileId),
      status,
      schoolId: employer.schoolId ?? schoolId ?? null,
      managerId: employer.contactId,
      slug: await this.generateUniqueSlug(rest.title),
      postedOn:
        status === JobStatusEnum.OPEN
          ? (safeDateFormat(new Date()) ?? undefined)
          : undefined,
    };

    // The school was already loaded above, so it isn't checked again.
    await this.commonJobValidations({ ...data, schoolId: undefined });

    // Created only after the other checks pass, so a rejected job leaves no
    // orphan address behind.
    const addressId =
      typeof location === 'string'
        ? location
        : (await this.addressService.create(location)).addressId;

    const job = await this.jobRepository.create({ ...data, addressId });

    return { message, job: await this.findEmployerJob(job.jobId) };
  }

  // Jobs the employer doesn't own are reported as not found so ids don't leak.
  async updateForEmployer(
    employer: ContactEntity,
    jobId: string,
    dto: UpdatePublicJobDto,
  ): Promise<JobEmployer> {
    const job = await this.jobRepository.findById(jobId);

    if (job == null || !(await this.isEmployerJob(employer, job))) {
      throw new NotFoundException('Job not found');
    }

    const { address, useSchoolAddress, schoolId, ...rest } = dto;

    this.checkAddressChoice(address, useSchoolAddress, schoolId);
    this.checkPayRange(rest.minPay ?? job.minPay, rest.maxPay ?? job.maxPay);

    const status = rest.status ?? job.status;
    // The first move out of pending is when the job gets posted. The slug is
    // kept on a title change so shared links keep working.
    const postedOn =
      status != null && status !== JobStatusEnum.PENDING
        ? (safeDateFormat(job.postedOn ?? new Date()) ?? undefined)
        : undefined;
    const data: UpdateJobDto = {
      ...rest,
      jobCategoryId:
        rest.jobProfileId != null
          ? await this.findProfileCategoryId(rest.jobProfileId)
          : undefined,
      postedOn,
      expiresAt: rest.expiresAt ?? safeDateFormat(job.expiresAt) ?? undefined,
    };

    await this.commonJobValidations(data, job);

    await this.applyAddressChange(employer, job, data, dto);

    await this.jobRepository.update(job, data);

    return await this.findEmployerJob(jobId);
  }

  // Moves the job to a new address or to a school's. Sets it on both the loaded
  // job and the data to save; neither changes when the dto has no address.
  private async applyAddressChange(
    employer: ContactEntity,
    job: JobEntity,
    data: UpdateJobDto,
    { address, useSchoolAddress, schoolId }: UpdatePublicJobDto,
  ) {
    if (address != null) {
      // A new address, since the current one may be shared with the school.
      job.address = await this.addressService.create(address);
      data.addressId = job.address.addressId;

      // An employer without a school only has a school on the job while it's
      // placed at that school.
      if (employer.schoolId == null) {
        job.school = null;
        job.schoolId = null;
      }
    } else if (useSchoolAddress === true) {
      const school = await this.findJobSchool(
        employer,
        schoolId ?? job.schoolId ?? undefined,
      );

      if (school?.address == null) {
        throw new BadRequestException('Pick a school that has an address');
      }

      job.school = school;
      job.schoolId = school.schoolId;
      job.address = school.address;
      data.addressId = school.address.addressId;
    }
  }

  // Employer jobs take their category from the job profile.
  async findProfileCategoryId(jobProfileId: string) {
    const jobProfile = await handleForeignKeyNotFound(
      () => this.jobProfileService.findById(jobProfileId),
      'Job Profile not found',
    );

    return jobProfile.jobCategoryId;
  }

  // The job is either at a school's address or at its own, never both.
  checkAddressChoice(
    address?: CreateAddressDto,
    useSchoolAddress?: boolean,
    schoolId?: string,
  ) {
    if (address != null && (useSchoolAddress === true || schoolId != null)) {
      throw new BadRequestException(
        'Send either an address or a school, not both',
      );
    }
  }

  // An employer with a school always posts at it; one without a school may
  // pick any school for the job.
  async findJobSchool(employer: ContactEntity, schoolId?: string) {
    if (employer.schoolId != null) {
      if (schoolId != null && schoolId !== employer.schoolId) {
        throw new BadRequestException('Jobs can only be posted at your school');
      }

      return this.schoolService.findById(employer.schoolId);
    }

    if (schoolId == null) {
      return null;
    }

    return handleForeignKeyNotFound(
      () => this.schoolService.findById(schoolId),
      'School not found',
    );
  }

  // Jobs the employer doesn't own are reported as not found so ids don't leak.
  async findOwnEmployerJob(
    employer: ContactEntity,
    jobId: string,
  ): Promise<JobEmployerResponseDto> {
    const job = await this.jobRepository.findEmployerJobById(jobId);

    if (job == null || !(await this.isEmployerJob(employer, job))) {
      throw new NotFoundException('Job not found');
    }

    await this.jobRepository.touchLastActivity(jobId);

    const {
      managerId: _managerId,
      staffManagerId: _staffManagerId,
      ...jobForEmployer
    } = job;

    const [recentApplications] =
      await this.jobRepository.findJobApplicationsForEmployer({
        job,
        page: 1,
        limit: 5,
      });

    return {
      job: jobForEmployer,
      recentApplications,
    };
  }

  async findEmployerJob(jobId: string): Promise<JobEmployer> {
    const job = await this.jobRepository.findEmployerJobById(jobId);

    if (job == null) {
      throw new NotFoundException('Job not found');
    }

    const {
      managerId: _managerId,
      staffManagerId: _staffManagerId,
      ...jobForEmployer
    } = job;

    return jobForEmployer;
  }

  // When IS_SCHOOL_REQUIRED_TO_POST_JOB is on, the employer needs a school
  // and owns only the jobs of that school.
  async getEmployerJobOwner(
    employer: ContactEntity,
  ): Promise<EmployerJobOwner> {
    const isSchoolRequired = await this.checkEmployerSchool(employer);

    return getEmployerJobOwner(employer, isSchoolRequired);
  }

  // Same ownership as EMPLOYER_JOB_SCOPE, for a job already loaded.
  async isEmployerJob(employer: ContactEntity, job: JobEntity) {
    return isEmployerJobOwner(await this.getEmployerJobOwner(employer), job);
  }

  // Returns whether a school is required, so callers don't read it again.
  async checkEmployerSchool(
    employer: ContactEntity,
    message = 'Set up your school profile first',
  ) {
    const isSchoolRequired = await this.isSchoolRequiredToPostJob();

    if (isSchoolRequired && employer.schoolId == null) {
      throw new BadRequestException(message);
    }

    return isSchoolRequired;
  }

  checkPayRange(minPay?: number | null, maxPay?: number | null) {
    if (minPay != null && maxPay != null && minPay > maxPay) {
      throw new BadRequestException(
        'Minimum pay cannot be more than maximum pay',
      );
    }
  }

  async generateUniqueSlug(title: string) {
    const slugifiedTitle = slugify(title);
    const baseSlug = slugifiedTitle !== '' ? slugifiedTitle : 'job';
    let slug = baseSlug;
    let suffix = 1;

    while (await this.jobRepository.slugExists(slug)) {
      suffix += 1;
      slug = `${baseSlug}-${suffix}`;
    }

    return slug;
  }

  async update(jobId: string, dto: UpdateJobDto): Promise<JobEntity> {
    const job = await this.findById(jobId);

    await this.commonJobValidations(dto, job);

    return await this.jobRepository.update(job, dto);
  }

  async delete(jobId: string) {
    const job = await this.findById(jobId);
    return this.jobRepository.delete(job);
  }

  async restore(jobId: string) {
    const job = await this.jobRepository.findById(jobId, true);

    if (job == null) {
      throw new NotFoundException('Job not found');
    }

    return this.jobRepository.restore(job);
  }

  async commonJobValidations<T extends UpdateJobDto>(dto: T, job?: JobEntity) {
    await handleForeignKeyNotFound(async () => {
      if (dto.addressId != null) {
        const address = await this.addressService.findById(dto.addressId);
        if (job != null) {
          job.address = address;
        }
        return address;
      }
    }, 'Address not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.jobCategoryId != null) {
        const jobCategory = await this.jobCategoryService.findById(
          dto.jobCategoryId,
        );
        if (job != null) {
          job.category = jobCategory;
        }
        return jobCategory;
      }
    }, 'Job Category not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.managerId != null) {
        const manager = await this.contactService.findOneById(dto.managerId);
        if (job != null) {
          job.manager = manager;
        }
        return manager;
      }
    }, 'Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.staffManagerId != null) {
        const staffManager = await this.staffService.findOneById(
          dto.staffManagerId,
        );

        if (job != null) {
          job.staffManager = staffManager;
        }

        return staffManager;
      }
    }, 'Staff Manager not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.jobProfileId != null) {
        const jobProfile = await this.jobProfileService.findById(
          dto.jobProfileId,
        );
        if (job != null) {
          job.profile = jobProfile;
        }

        return jobProfile;
      }
    }, 'Job Profile not found');

    await handleForeignKeyNotFound(async () => {
      if (dto.schoolId != null) {
        const school = await this.schoolService.findById(dto.schoolId);
        if (job != null) {
          job.school = school;
        }
        return school;
      }
    }, 'School not found');

    if (
      dto.postedOn != null &&
      dto.expiresAt != null &&
      new Date(dto.postedOn) > new Date(dto.expiresAt)
    ) {
      throw new BadRequestException(
        'Posted date cannot be after expiration date',
      );
    } else if (
      dto.status != null &&
      dto.status !== JobStatusEnum.PENDING &&
      dto.postedOn == null
    ) {
      throw new BadRequestException(
        'Posted date is required for non-pending jobs',
      );
    } else if (
      job?.status === JobStatusEnum.PENDING &&
      dto.status === JobStatusEnum.PAUSED
    ) {
      throw new BadRequestException(
        'Job cannot be set to paused from pending status',
      );
    }
  }

  // Missing, deactivated or non-boolean values fall back to the default.
  async isSchoolRequiredToPostJob(): Promise<boolean> {
    const configValue = await this.systemConfigsService.findActiveValueByKey(
      IS_SCHOOL_REQUIRED_TO_POST_JOB_CONFIG_KEY,
    );

    switch (configValue?.trim().toLowerCase()) {
      case 'true':
        return true;
      case 'false':
        return false;
      case undefined:
      default:
        return DEFAULT_IS_SCHOOL_REQUIRED_TO_POST_JOB;
    }
  }

  async getExpiringSoonDays(): Promise<number> {
    const configValue = await this.systemConfigsService.findActiveValueByKey(
      'JOB_EXPIRING_SOON_DAYS',
    );
    const expiringSoonDays = Number(configValue);

    return (configValue?.trim() ?? '') !== '' &&
      Number.isSafeInteger(expiringSoonDays) &&
      expiringSoonDays >= 0
      ? expiringSoonDays
      : 7;
  }

  isJobPublicallyAvailable(job: JobEntity) {
    if (job.schoolId != null && job.school?.verifiedAt == null) {
      throw new NotFoundException('Job not found');
    }
  }
}
