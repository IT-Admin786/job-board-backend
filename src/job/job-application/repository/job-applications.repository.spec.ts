import { randomUUID } from 'crypto';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { createTestingModule } from '@/shared/modules';
import { JobApplicationRepository } from './job-applications.repository';

describe('JobApplicationRepository', () => {
  let service: JobApplicationRepository;
  let dataSource: DataSource;
  let roleRepository: Repository<RoleEntity>;
  let jobApplicationRepository: Repository<JobApplicationEntity>;

  let role: RoleEntity;
  let contactA: ContactEntity;
  let contactB: ContactEntity;
  let jobIdOne: string;
  let jobIdTwo: string;
  let appOne: JobApplicationEntity;
  let appTwo: JobApplicationEntity;
  let appThree: JobApplicationEntity;
  let appFour: JobApplicationEntity;

  beforeAll(async () => {
    const module = await createTestingModule({
      entities: [RoleEntity, JobApplicationEntity],
      providers: [JobApplicationRepository],
    });

    service = module.get(JobApplicationRepository);
    dataSource = module.get(getDataSourceToken('postgres'));
    roleRepository = module.get(getRepositoryToken(RoleEntity, 'postgres'));
    jobApplicationRepository = module.get(
      getRepositoryToken(JobApplicationEntity, 'postgres'),
    );

    const suffix = randomUUID();
    jobIdOne = randomUUID();
    jobIdTwo = randomUUID();

    role = await roleRepository.save(
      roleRepository.create({ name: `test-role-${suffix}` }),
    );

    // NOTE: contacts are seeded via a raw insert (instead of the ContactEntity
    // repository) because the shared test database's `auth.contacts` table is
    // currently missing columns present on the entity (e.g. `deactivated_at`),
    // which is a pre-existing test-database drift unrelated to this feature.
    // Job applications only need a valid contact_id to satisfy the FK
    // constraint, so a minimal raw insert avoids that unrelated issue.
    const insertContact = async (
      firstName: string,
      lastName: string,
      email: string,
      mobile: string,
    ): Promise<ContactEntity> => {
      const [row] = await dataSource.query<{ contact_id: string }[]>(
        `INSERT INTO auth.contacts
          (firstname, lastname, email, mobile_country_code, mobile, password_hash, role_id, last_logged_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, now())
        RETURNING contact_id`,
        [
          firstName,
          lastName,
          email,
          '1',
          mobile,
          'hashed-password',
          role.roleId,
        ],
      );

      return { contactId: row.contact_id } as ContactEntity;
    };

    const randomMobile = () =>
      String(Math.floor(1000000000 + Math.random() * 8999999999));

    contactA = await insertContact(
      'Applicant',
      'A',
      `applicant-a-${suffix}@example.com`,
      randomMobile(),
    );

    contactB = await insertContact(
      'Applicant',
      'B',
      `applicant-b-${suffix}@example.com`,
      randomMobile(),
    );

    const baseApplication = {
      hasWorkedHereBefore: false,
      socialSecurityNumber: '123-45-6789',
      primaryMobileCountryCode: '1',
      primaryMobile: '9998887777',
      isAuthorizedToWork: true,
      yearsOfExperience: 2,
      agreeToTerms: true,
      eSignature: 'John Doe',
    };

    appOne = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        contactId: contactA.contactId,
        jobId: jobIdOne,
        firstName: 'Alice',
        lastName: 'Wonder',
        status: JobApplicationStatusEnum.APPLIED,
      }),
    );

    appTwo = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        contactId: contactA.contactId,
        jobId: jobIdTwo,
        firstName: 'Alice',
        lastName: 'Wonder',
        status: JobApplicationStatusEnum.SHORTLISTED,
      }),
    );

    appThree = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        contactId: contactB.contactId,
        jobId: jobIdOne,
        firstName: 'Bob',
        lastName: 'Builder',
        status: JobApplicationStatusEnum.DRAFT,
      }),
    );

    appFour = await jobApplicationRepository.save(
      jobApplicationRepository.create({
        ...baseApplication,
        contactId: contactB.contactId,
        jobId: jobIdOne,
        firstName: 'Charlie',
        lastName: 'Chaplin',
        status: JobApplicationStatusEnum.REJECTED,
      }),
    );
  });

  afterAll(async () => {
    await jobApplicationRepository.delete({
      jobApplicationId: appOne.jobApplicationId,
    });
    await jobApplicationRepository.delete({
      jobApplicationId: appTwo.jobApplicationId,
    });
    await jobApplicationRepository.delete({
      jobApplicationId: appThree.jobApplicationId,
    });
    await jobApplicationRepository.delete({
      jobApplicationId: appFour.jobApplicationId,
    });
    await dataSource.query('DELETE FROM auth.contacts WHERE contact_id = $1', [
      contactA.contactId,
    ]);
    await dataSource.query('DELETE FROM auth.contacts WHERE contact_id = $1', [
      contactB.contactId,
    ]);
    await roleRepository.delete({ roleId: role.roleId });

    await dataSource?.destroy();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('filters by jobId', async () => {
      const [data, total] = await service.findAll({ jobId: jobIdOne });

      expect(total).toBe(3);
      expect(data.every((application) => application.jobId === jobIdOne)).toBe(
        true,
      );
    });

    it('filters by contactId', async () => {
      const [data, total] = await service.findAll({
        contactId: contactA.contactId,
      });

      expect(total).toBe(2);
      expect(
        data.every(
          (application) => application.contactId === contactA.contactId,
        ),
      ).toBe(true);
    });

    it('filters by status', async () => {
      const [data, total] = await service.findAll({
        jobId: jobIdOne,
        status: JobApplicationStatusEnum.REJECTED,
      });

      expect(total).toBe(1);
      expect(data[0].jobApplicationId).toBe(appFour.jobApplicationId);
    });

    it('searches by applicant name', async () => {
      const [data, total] = await service.findAll({
        contactId: contactA.contactId,
        search: 'Alice',
      });

      expect(total).toBe(2);
      expect(data.map((a) => a.jobApplicationId).sort()).toEqual(
        [appOne.jobApplicationId, appTwo.jobApplicationId].sort(),
      );
    });

    it('does not return sensitive fields', async () => {
      const [data] = await service.findAll({ jobId: jobIdOne });

      for (const application of data) {
        const raw = application as unknown as Record<string, unknown>;
        expect(raw.socialSecurityNumber).toBeUndefined();
        expect(raw.eSignature).toBeUndefined();
      }
    });

    it('paginates results', async () => {
      const pageOne = await service.findAll({
        contactId: contactB.contactId,
        page: 1,
        limit: 1,
      });
      const pageTwo = await service.findAll({
        contactId: contactB.contactId,
        page: 2,
        limit: 1,
      });

      expect(pageOne[1]).toBe(2);
      expect(pageOne[0]).toHaveLength(1);
      expect(pageTwo[0]).toHaveLength(1);
      expect(pageOne[0][0].jobApplicationId).not.toBe(
        pageTwo[0][0].jobApplicationId,
      );
    });
  });

  describe('findById', () => {
    it('returns the application without sensitive fields', async () => {
      const result = await service.findById(appOne.jobApplicationId);

      expect(result).not.toBeNull();
      expect(result?.firstName).toBe('Alice');
      expect(result?.status).toBe(JobApplicationStatusEnum.APPLIED);
      const raw = result as unknown as Record<string, unknown>;
      expect(raw.socialSecurityNumber).toBeUndefined();
      expect(raw.eSignature).toBeUndefined();
    });

    it('returns null when the application does not exist', async () => {
      const result = await service.findById(randomUUID());

      expect(result).toBeNull();
    });
  });

  describe('updateStatus', () => {
    it('updates status and remark without touching unrelated fields', async () => {
      const reviewedAt = new Date();

      await service.updateStatus(appThree.jobApplicationId, {
        status: JobApplicationStatusEnum.HIRED,
        remark: 'Great fit',
        reviewedAt,
      });

      const fullRow = await jobApplicationRepository.findOne({
        where: { jobApplicationId: appThree.jobApplicationId },
      });

      expect(fullRow?.status).toBe(JobApplicationStatusEnum.HIRED);
      expect(fullRow?.remark).toBe('Great fit');
      expect(fullRow?.reviewedAt).not.toBeNull();
      expect(fullRow?.socialSecurityNumber).toBe('123-45-6789');
      expect(fullRow?.eSignature).toBe('John Doe');
    });
  });
});
