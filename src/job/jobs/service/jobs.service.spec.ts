import { createMock } from '@golevelup/ts-jest';
import { Test, TestingModule } from '@nestjs/testing';

import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { StaffsService } from '@/auth/staffs/service';
import { SystemConfigsService } from '@/common/system-configs/service';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobCategoriesService } from '@/job/job-categories/service';
import { JobProfilesService } from '@/job/job-profiles/service';
import { JobEntity } from '@/job/jobs/entity';
import { JobRepository } from '@/job/jobs/repository';
import { JobStatusEnum } from '@/job/types';
import { AddressEntity } from '@/school/addresses/entity';
import { AddressesService } from '@/school/addresses/service';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import { JobsService } from './jobs.service';

describe('JobsService', () => {
  let service: JobsService;
  let jobRepository: JobRepository;
  let addressesService: AddressesService;
  let schoolsService: SchoolsService;
  let systemConfigsService: SystemConfigsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JobsService,
        { provide: JobRepository, useValue: createMock<JobRepository>() },
        { provide: AddressesService, useValue: createMock<AddressesService>() },
        { provide: ContactsService, useValue: createMock<ContactsService>() },
        { provide: SchoolsService, useValue: createMock<SchoolsService>() },
        { provide: StaffsService, useValue: createMock<StaffsService>() },
        {
          provide: JobCategoriesService,
          useValue: createMock<JobCategoriesService>(),
        },
        {
          provide: JobProfilesService,
          useValue: createMock<JobProfilesService>(),
        },
        {
          provide: SystemConfigsService,
          useValue: createMock<SystemConfigsService>(),
        },
      ],
    }).compile();

    service = module.get<JobsService>(JobsService);
    jobRepository = module.get<JobRepository>(JobRepository);
    addressesService = module.get<AddressesService>(AddressesService);
    schoolsService = module.get<SchoolsService>(SchoolsService);
    systemConfigsService =
      module.get<SystemConfigsService>(SystemConfigsService);
  });

  const setSchoolRequired = (value: 'true' | 'false') =>
    jest
      .spyOn(systemConfigsService, 'findActiveValueByKey')
      .mockResolvedValue(value);

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findEmployerJobPerformance', () => {
    it("queries only the jobs of the employer's school when a school is required", async () => {
      setSchoolRequired('true');
      const dto = { page: 1, limit: 10 };
      const findSpy = jest
        .spyOn(jobRepository, 'findEmployerJobPerformance')
        .mockResolvedValue([[], 0]);

      await service.findEmployerJobPerformance(
        { contactId: 'contact-1', schoolId: 'school-1' } as ContactEntity,
        dto,
      );

      expect(findSpy).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: null },
        dto,
      );
    });

    it('rejects an employer without a school when a school is required', async () => {
      setSchoolRequired('true');

      await expect(
        service.findEmployerJobPerformance(
          { contactId: 'contact-1', schoolId: null } as ContactEntity,
          {},
        ),
      ).rejects.toThrow('Set up your school profile first');
    });

    it("queries the employer's school and posted jobs when a school is not required", async () => {
      setSchoolRequired('false');
      const dto = { page: 1, limit: 10 };
      const findSpy = jest
        .spyOn(jobRepository, 'findEmployerJobPerformance')
        .mockResolvedValue([[], 0]);

      await service.findEmployerJobPerformance(
        { contactId: 'contact-1', schoolId: 'school-1' } as ContactEntity,
        dto,
      );

      expect(findSpy).toHaveBeenCalledWith(
        { schoolId: 'school-1', managerId: 'contact-1' },
        dto,
      );
    });

    it('queries the school-less jobs of an employer without a school', async () => {
      setSchoolRequired('false');
      const findSpy = jest
        .spyOn(jobRepository, 'findEmployerJobPerformance')
        .mockResolvedValue([[], 0]);

      await service.findEmployerJobPerformance(
        { contactId: 'contact-1', schoolId: null } as ContactEntity,
        {},
      );

      expect(findSpy).toHaveBeenCalledWith(
        { schoolId: null, managerId: 'contact-1' },
        {},
      );
    });
  });

  describe('createForEmployer', () => {
    const employer = {
      contactId: 'contact-1',
      schoolId: 'school-1',
    } as ContactEntity;
    const dto = {
      jobCategoryId: 'category-1',
      jobProfileId: 'profile-1',
      title: 'Math Teacher',
    };

    beforeEach(() => {
      jest
        .spyOn(schoolsService, 'findById')
        .mockResolvedValue({ addressId: 'school-address' } as SchoolEntity);
      jest.spyOn(jobRepository, 'slugExists').mockResolvedValue(false);
      jest
        .spyOn(jobRepository, 'create')
        .mockResolvedValue({ jobId: 'job-1' } as JobEntity);
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue({
        jobId: 'job-1',
        managerId: 'contact-1',
        staffManagerId: null,
      } as JobEntity);
    });

    it("saves a draft at the school's address, managed by the employer", async () => {
      const createSpy = jest.spyOn(jobRepository, 'create');

      const { job } = await service.createForEmployer(employer, dto);

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          schoolId: 'school-1',
          managerId: 'contact-1',
          addressId: 'school-address',
          slug: 'math-teacher',
          status: JobStatusEnum.PENDING,
          postedOn: undefined,
        }),
      );
      expect(job).toEqual({ jobId: 'job-1' });
    });

    it('sets the posted date when publishing and adds a suffix to a taken slug', async () => {
      jest
        .spyOn(jobRepository, 'slugExists')
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      const createSpy = jest.spyOn(jobRepository, 'create');

      await service.createForEmployer(employer, {
        ...dto,
        status: JobStatusEnum.OPEN,
      });

      const [data] = createSpy.mock.calls[0];

      expect(data.slug).toBe('math-teacher-2');
      expect(data.postedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('creates a new address when one is given', async () => {
      const address = {
        country: 'United States',
        state: 'New York',
        city: 'Brooklyn',
        zipCode: '11201',
      };
      jest
        .spyOn(addressesService, 'create')
        .mockResolvedValue({ addressId: 'new-address' } as AddressEntity);
      const createSpy = jest.spyOn(jobRepository, 'create');

      await service.createForEmployer(employer, { ...dto, address });

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ addressId: 'new-address' }),
      );
      expect(createSpy.mock.calls[0][0]).not.toHaveProperty('address');
    });

    it('rejects an employer without a school when a school is required', async () => {
      jest
        .spyOn(systemConfigsService, 'findActiveValueByKey')
        .mockResolvedValue('true');

      await expect(
        service.createForEmployer({ schoolId: null } as ContactEntity, dto),
      ).rejects.toThrow('Set up your school profile before posting a job');
    });

    it('requires a school when the config is missing', async () => {
      jest
        .spyOn(systemConfigsService, 'findActiveValueByKey')
        .mockResolvedValue(null);

      await expect(
        service.createForEmployer({ schoolId: null } as ContactEntity, dto),
      ).rejects.toThrow('Set up your school profile before posting a job');
    });

    describe('when a school is not required', () => {
      const schoolLessEmployer = {
        contactId: 'contact-1',
        schoolId: null,
      } as ContactEntity;
      const address = {
        country: 'United States',
        state: 'New York',
        city: 'Brooklyn',
        zipCode: '11201',
      };

      beforeEach(() => {
        jest
          .spyOn(systemConfigsService, 'findActiveValueByKey')
          .mockResolvedValue('false');
      });

      it('posts a school-less job at the given address', async () => {
        jest
          .spyOn(addressesService, 'create')
          .mockResolvedValue({ addressId: 'new-address' } as AddressEntity);
        const createSpy = jest.spyOn(jobRepository, 'create');
        const findSchoolSpy = jest.spyOn(schoolsService, 'findById');

        await service.createForEmployer(schoolLessEmployer, {
          ...dto,
          address,
        });

        expect(findSchoolSpy).not.toHaveBeenCalled();
        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            schoolId: null,
            managerId: 'contact-1',
            addressId: 'new-address',
          }),
        );
      });

      it("posts a job at a picked school's address", async () => {
        jest.spyOn(schoolsService, 'findById').mockResolvedValue({
          schoolId: 'school-2',
          addressId: 'school-2-address',
        } as SchoolEntity);
        const createSpy = jest.spyOn(jobRepository, 'create');

        await service.createForEmployer(schoolLessEmployer, {
          ...dto,
          schoolId: 'school-2',
          useSchoolAddress: true,
        });

        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            schoolId: 'school-2',
            managerId: 'contact-1',
            addressId: 'school-2-address',
          }),
        );
      });

      it('rejects a picked school together with an address', async () => {
        await expect(
          service.createForEmployer(schoolLessEmployer, {
            ...dto,
            schoolId: 'school-2',
            address,
          }),
        ).rejects.toThrow('Send either an address or a school, not both');
      });

      it('rejects a school-less job without a location', async () => {
        await expect(
          service.createForEmployer(schoolLessEmployer, dto),
        ).rejects.toThrow('Add a location for the job');
      });

      it("still attaches the employer's school when they have one", async () => {
        const createSpy = jest.spyOn(jobRepository, 'create');

        await service.createForEmployer(employer, dto);

        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            schoolId: 'school-1',
            addressId: 'school-address',
          }),
        );
      });
    });

    it("rejects a school other than the employer's own", async () => {
      await expect(
        service.createForEmployer(employer, { ...dto, schoolId: 'school-2' }),
      ).rejects.toThrow('Jobs can only be posted at your school');
    });

    it('rejects a job without a location when the school has no address', async () => {
      jest
        .spyOn(schoolsService, 'findById')
        .mockResolvedValue({ addressId: null } as SchoolEntity);

      await expect(service.createForEmployer(employer, dto)).rejects.toThrow(
        'Add a location for the job',
      );
    });

    it('rejects a minimum pay above the maximum pay', async () => {
      await expect(
        service.createForEmployer(employer, {
          ...dto,
          minPay: 60000,
          maxPay: 40000,
        }),
      ).rejects.toThrow('Minimum pay cannot be more than maximum pay');
    });
  });

  describe('findBySlugPublic', () => {
    const findBySlug = (job: Partial<JobEntity>) =>
      jest.spyOn(jobRepository, 'findBySlug').mockResolvedValue({
        applicantsCount: 0,
        ...job,
      } as JobEntity & {
        applicantsCount: number;
      });

    it('returns a job at a verified school with similar jobs', async () => {
      findBySlug({
        jobId: 'job-1',
        schoolId: 'school-1',
        school: { verifiedAt: new Date('2026-01-01') } as SchoolEntity,
      });
      jest.spyOn(jobRepository, 'findSimilar').mockResolvedValue([]);

      await expect(service.findBySlugPublic('teacher')).resolves.toEqual(
        expect.objectContaining({ jobId: 'job-1', similarJobs: [] }),
      );
    });

    it('returns a job posted without a school', async () => {
      findBySlug({ jobId: 'job-1', schoolId: null, school: null });
      jest.spyOn(jobRepository, 'findSimilar').mockResolvedValue([]);

      await expect(service.findBySlugPublic('teacher')).resolves.toEqual(
        expect.objectContaining({ jobId: 'job-1' }),
      );
    });

    it('hides a job whose school is awaiting verification', async () => {
      findBySlug({
        jobId: 'job-1',
        schoolId: 'school-1',
        school: { verifiedAt: null } as SchoolEntity,
      });

      await expect(service.findBySlugPublic('teacher')).rejects.toThrow(
        'Job not found',
      );
    });
  });

  describe('findEmployerJobPreview', () => {
    const employer = {
      contactId: 'contact-1',
      schoolId: 'school-1',
    } as ContactEntity;

    it("returns the employer's unpublished job with similar jobs", async () => {
      const job = {
        jobId: 'job-1',
        schoolId: 'school-1',
        status: JobStatusEnum.PENDING,
        applicantsCount: 0,
      } as JobEntity & { applicantsCount: number };
      jest.spyOn(jobRepository, 'findDetailById').mockResolvedValue(job);
      jest.spyOn(jobRepository, 'findSimilar').mockResolvedValue([]);

      await expect(
        service.findEmployerJobPreview(employer, 'job-1'),
      ).resolves.toEqual({ ...job, similarJobs: [], isApplied: false });
    });

    it("records the preview as the job's last activity", async () => {
      jest.spyOn(jobRepository, 'findDetailById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-1',
        applicantsCount: 0,
      } as JobEntity & { applicantsCount: number });
      jest.spyOn(jobRepository, 'findSimilar').mockResolvedValue([]);
      const touchSpy = jest.spyOn(jobRepository, 'touchLastActivity');

      await service.findEmployerJobPreview(employer, 'job-1');

      expect(touchSpy).toHaveBeenCalledWith('job-1');
    });

    it("doesn't record activity on another school's job", async () => {
      jest.spyOn(jobRepository, 'findDetailById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
        applicantsCount: 0,
      } as JobEntity & { applicantsCount: number });
      const touchSpy = jest.spyOn(jobRepository, 'touchLastActivity');

      await expect(
        service.findEmployerJobPreview(employer, 'job-1'),
      ).rejects.toThrow('Job not found');
      expect(touchSpy).not.toHaveBeenCalled();
    });

    it("rejects another school's job as not found", async () => {
      jest.spyOn(jobRepository, 'findDetailById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
        applicantsCount: 0,
      } as JobEntity & { applicantsCount: number });

      await expect(
        service.findEmployerJobPreview(employer, 'job-1'),
      ).rejects.toThrow('Job not found');
    });
  });

  describe('findOwnEmployerJob', () => {
    const employer = {
      contactId: 'contact-1',
      schoolId: 'school-1',
    } as ContactEntity;

    it("returns the employer's school job without manager ids and its recent applications", async () => {
      const job = {
        jobId: 'job-1',
        schoolId: 'school-1',
        managerId: 'contact-2',
        staffManagerId: 'staff-1',
      } as JobEntity;
      const recentApplications = [
        { jobApplicationId: 'application-1' },
      ] as JobApplicationEntity[];
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue(job);
      const applicationsSpy = jest
        .spyOn(jobRepository, 'findJobApplicationsForEmployer')
        .mockResolvedValue([recentApplications, 1]);

      await expect(
        service.findOwnEmployerJob(employer, 'job-1'),
      ).resolves.toEqual({
        job: { jobId: 'job-1', schoolId: 'school-1' },
        recentApplications,
      });
      expect(applicationsSpy).toHaveBeenCalledWith({
        job,
        page: 1,
        limit: 5,
      });
    });

    it('records opening the job as its last activity', async () => {
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-1',
      } as JobEntity);
      const touchSpy = jest.spyOn(jobRepository, 'touchLastActivity');

      await service.findOwnEmployerJob(employer, 'job-1');

      expect(touchSpy).toHaveBeenCalledWith('job-1');
    });

    it("rejects another school's job as not found", async () => {
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
      } as JobEntity);

      await expect(
        service.findOwnEmployerJob(employer, 'job-1'),
      ).rejects.toThrow('Job not found');
    });

    it('rejects a missing job as not found', async () => {
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue(null);

      await expect(
        service.findOwnEmployerJob(employer, 'job-1'),
      ).rejects.toThrow('Job not found');
    });
  });

  describe('updateForEmployer', () => {
    const employer = {
      contactId: 'contact-1',
      schoolId: 'school-1',
    } as ContactEntity;

    it("rejects another employer's school-less job as not found", async () => {
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: null,
        managerId: 'contact-2',
      } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await expect(
        service.updateForEmployer(employer, 'job-1', { title: 'New' }),
      ).rejects.toThrow('Job not found');
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('rejects a job the employer posted at another school when a school is required', async () => {
      setSchoolRequired('true');
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
        managerId: 'contact-1',
      } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await expect(
        service.updateForEmployer(
          { contactId: 'contact-1', schoolId: 'school-1' } as ContactEntity,
          'job-1',
          { title: 'New' },
        ),
      ).rejects.toThrow('Job not found');
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('updates a school-less job the employer posted', async () => {
      setSchoolRequired('false');
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: null,
        managerId: 'contact-1',
      } as JobEntity);
      jest
        .spyOn(jobRepository, 'findEmployerJobById')
        .mockResolvedValue({ jobId: 'job-1' } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await service.updateForEmployer(
        { contactId: 'contact-1', schoolId: null } as ContactEntity,
        'job-1',
        { title: 'New' },
      );

      expect(updateSpy).toHaveBeenCalled();
    });

    it('updates a job the employer posted at a school they picked', async () => {
      setSchoolRequired('false');
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
        managerId: 'contact-1',
      } as JobEntity);
      jest
        .spyOn(jobRepository, 'findEmployerJobById')
        .mockResolvedValue({ jobId: 'job-1' } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await service.updateForEmployer(
        { contactId: 'contact-1', schoolId: null } as ContactEntity,
        'job-1',
        { title: 'New' },
      );

      expect(updateSpy).toHaveBeenCalled();
    });

    it("moves a school-less employer's job to a picked school's address", async () => {
      setSchoolRequired('false');
      const job = {
        jobId: 'job-1',
        schoolId: null,
        managerId: 'contact-1',
      } as JobEntity;
      const school = {
        schoolId: 'school-2',
        address: { addressId: 'school-2-address' },
      } as SchoolEntity;
      jest.spyOn(jobRepository, 'findById').mockResolvedValue(job);
      jest.spyOn(schoolsService, 'findById').mockResolvedValue(school);
      jest
        .spyOn(jobRepository, 'findEmployerJobById')
        .mockResolvedValue({ jobId: 'job-1' } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await service.updateForEmployer(
        { contactId: 'contact-1', schoolId: null } as ContactEntity,
        'job-1',
        { schoolId: 'school-2', useSchoolAddress: true },
      );

      expect(job.schoolId).toBe('school-2');
      expect(updateSpy).toHaveBeenCalledWith(
        job,
        expect.objectContaining({ addressId: 'school-2-address' }),
      );
    });

    it("rejects another school's job as not found", async () => {
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-2',
      } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      await expect(
        service.updateForEmployer(employer, 'job-1', { title: 'New' }),
      ).rejects.toThrow('Job not found');
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('keeps the original posted date and hides the manager fields', async () => {
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-1',
        status: JobStatusEnum.OPEN,
        postedOn: '2026-10-01' as unknown as Date,
        expiresAt: null,
      } as JobEntity);
      jest.spyOn(jobRepository, 'findEmployerJobById').mockResolvedValue({
        jobId: 'job-1',
        managerId: 'contact-1',
        staffManagerId: 'staff-1',
      } as JobEntity);
      const updateSpy = jest.spyOn(jobRepository, 'update');

      const job = await service.updateForEmployer(employer, 'job-1', {
        status: JobStatusEnum.PAUSED,
      });

      expect(updateSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          status: JobStatusEnum.PAUSED,
          postedOn: '2026-10-01',
        }),
      );
      expect(job).toEqual({ jobId: 'job-1' });
    });

    it('rejects a minimum pay above the stored maximum pay', async () => {
      jest.spyOn(jobRepository, 'findById').mockResolvedValue({
        jobId: 'job-1',
        schoolId: 'school-1',
        maxPay: 40000,
      } as JobEntity);

      await expect(
        service.updateForEmployer(employer, 'job-1', { minPay: 60000 }),
      ).rejects.toThrow('Minimum pay cannot be more than maximum pay');
    });
  });
});
