import { randomUUID } from 'crypto';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { RoleEntity } from '@/auth/roles/entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import { JobApplicationStatusEnum } from '@/job/types';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationsAdminController } from './job-applications.admin.controller';

describe('JobApplicationsAdminController', () => {
  let controller: JobApplicationsAdminController;
  let dataSource: DataSource;
  let roleRepository: Repository<RoleEntity>;
  let jobApplicationRepository: Repository<JobApplicationEntity>;

  let role: RoleEntity;
  let contactId: string;
  let jobId: string;
  let application: JobApplicationEntity;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [RoleEntity, JobApplicationEntity],
      controllers: [JobApplicationsAdminController],
      providers: [JobApplicationRepository, JobApplicationsService],
    });

    controller = module.get(JobApplicationsAdminController);
    dataSource = module.get(getDataSourceToken('postgres'));
    roleRepository = module.get(getRepositoryToken(RoleEntity, 'postgres'));
    jobApplicationRepository = module.get(
      getRepositoryToken(JobApplicationEntity, 'postgres'),
    );

    const suffix = randomUUID();
    jobId = randomUUID();

    role = await roleRepository.save(
      roleRepository.create({ name: `test-role-ctrl-${suffix}` }),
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
        'Ctrl',
        'Test',
        `ctrl-test-${suffix}@example.com`,
        '1',
        mobile,
        'hashed-password',
        role.roleId,
      ],
    );
    contactId = row.contact_id;

    application = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        contactId,
        jobId,
        firstName: 'Casey',
        lastName: 'Controller',
        hasWorkedHereBefore: false,
        socialSecurityNumber: '111-22-3333',
        primaryMobileCountryCode: '1',
        primaryMobile: '9998887777',
        isAuthorizedToWork: true,
        yearsOfExperience: 1,
        agreeToTerms: true,
        eSignature: 'Casey Controller',
        status: JobApplicationStatusEnum.APPLIED,
      }),
    );
  });

  afterAll(async () => {
    await jobApplicationRepository.delete({
      jobApplicationId: application.jobApplicationId,
    });
    await dataSource.query('DELETE FROM auth.contacts WHERE contact_id = $1', [
      contactId,
    ]);
    await roleRepository.delete({ roleId: role.roleId });

    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('GET / returns a paginated success response', async () => {
    const response = await controller.findAll({ jobId });

    expect(response.success).toBe(true);
    expect(response.total).toBe(1);
    expect(response.data).toHaveLength(1);
    expect(response.data[0].jobApplicationId).toBe(
      application.jobApplicationId,
    );
  });

  it('GET /:jobApplicationId returns a success response', async () => {
    const response = await controller.findById(application.jobApplicationId);

    expect(response.success).toBe(true);
    expect(response.data?.jobApplicationId).toBe(application.jobApplicationId);
  });

  it('GET /:jobApplicationId throws for a non-existent id', async () => {
    await expect(controller.findById(randomUUID())).rejects.toThrow();
  });

  it('PATCH /:jobApplicationId/status updates the status', async () => {
    const response = await controller.updateStatus(
      application.jobApplicationId,
      { status: JobApplicationStatusEnum.HIRED, remark: 'Offer extended' },
    );

    expect(response.success).toBe(true);
    expect(response.data?.status).toBe(JobApplicationStatusEnum.HIRED);
    expect(response.data?.remark).toBe('Offer extended');
  });
});
