import { randomUUID } from 'crypto';
import { NotFoundException } from '@nestjs/common';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobApplicationStatusEnum } from '@/job/types';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationsService } from './job-applications.service';

describe('JobApplicationsService', () => {
  let service: JobApplicationsService;
  let dataSource: DataSource;
  let roleRepository: Repository<RoleEntity>;
  let jobApplicationRepository: Repository<JobApplicationEntity>;

  let role: RoleEntity;
  let contactId: string;
  let jobId: string;
  let application: JobApplicationEntity;
  let draftApplication: JobApplicationEntity;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [RoleEntity, JobApplicationEntity],
      providers: [JobApplicationRepository, JobApplicationsService],
    });

    service = module.get(JobApplicationsService);
    dataSource = module.get(getDataSourceToken('postgres'));
    roleRepository = module.get(getRepositoryToken(RoleEntity, 'postgres'));
    jobApplicationRepository = module.get(
      getRepositoryToken(JobApplicationEntity, 'postgres'),
    );

    const suffix = randomUUID();
    jobId = randomUUID();

    role = await roleRepository.save(
      roleRepository.create({ name: `test-role-svc-${suffix}` }),
    );

    // See job-applications.repository.spec.ts for why contacts are seeded via
    // a raw insert rather than the ContactEntity repository.
    const mobile = String(Math.floor(1000000000 + Math.random() * 8999999999));
    const [row] = await dataSource.query<{ contact_id: string }[]>(
      `INSERT INTO auth.contacts
        (firstname, lastname, email, mobile_country_code, mobile, password_hash, role_id, last_logged_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, now())
      RETURNING contact_id`,
      [
        'Service',
        'Test',
        `svc-test-${suffix}@example.com`,
        '1',
        mobile,
        'hashed-password',
        role.roleId,
      ],
    );
    contactId = row.contact_id;

    const baseApplication = {
      contactId,
      hasWorkedHereBefore: false,
      socialSecurityNumber: '987-65-4321',
      primaryMobileCountryCode: '1',
      primaryMobile: '9998887777',
      isAuthorizedToWork: true,
      yearsOfExperience: 3,
      agreeToTerms: true,
      eSignature: 'Service Test',
    };

    application = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        jobId,
        firstName: 'Sam',
        lastName: 'Service',
        status: JobApplicationStatusEnum.APPLIED,
      }),
    );

    draftApplication = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        jobId,
        firstName: 'Drew',
        lastName: 'Draft',
        status: JobApplicationStatusEnum.DRAFT,
      }),
    );
  });

  afterAll(async () => {
    await jobApplicationRepository.delete({
      jobApplicationId: application.jobApplicationId,
    });
    await jobApplicationRepository.delete({
      jobApplicationId: draftApplication.jobApplicationId,
    });
    await dataSource.query('DELETE FROM auth.contacts WHERE contact_id = $1', [
      contactId,
    ]);
    await roleRepository.delete({ roleId: role.roleId });

    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findById', () => {
    it('returns the mapped response for an existing application', async () => {
      const result = await service.findById(application.jobApplicationId);

      expect(result.jobApplicationId).toBe(application.jobApplicationId);
      expect(result.firstName).toBe('Sam');
      expect(result.status).toBe(JobApplicationStatusEnum.APPLIED);
      const raw = result as unknown as Record<string, unknown>;
      expect(raw.socialSecurityNumber).toBeUndefined();
      expect(raw.eSignature).toBeUndefined();
    });

    it('throws NotFoundException when the application does not exist', async () => {
      await expect(service.findById(randomUUID())).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('returns paginated, filtered applications', async () => {
      const { data, total } = await service.findAll({ jobId });

      expect(total).toBe(2);
      expect(data).toHaveLength(2);
    });
  });

  describe('updateStatus', () => {
    it('updates the status and remark, and sets reviewedAt', async () => {
      const result = await service.updateStatus(application.jobApplicationId, {
        status: JobApplicationStatusEnum.SHORTLISTED,
        remark: 'Looks promising',
      });

      expect(result.status).toBe(JobApplicationStatusEnum.SHORTLISTED);
      expect(result.remark).toBe('Looks promising');
      expect(result.reviewedAt).not.toBeNull();
    });

    it('throws NotFoundException when the application does not exist', async () => {
      await expect(
        service.updateStatus(randomUUID(), {
          status: JobApplicationStatusEnum.REJECTED,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('countApplicants (regression)', () => {
    it('still excludes draft applications', async () => {
      const count = await service.countApplicants(jobId);

      expect(count).toBe(1);
    });
  });
});
