import argon2 from 'argon2';
import type { DataSource, Repository } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { ContactEntity } from '@/auth/contacts/entity';
import { RoleEntity } from '@/auth/roles/entity';
import { JobApplicationEntity } from '@/job/entity/job-applications.entity';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';

type DemoApplicant = {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
};

const DEMO_APPLICANTS: DemoApplicant[] = [
  {
    firstName: 'Ava',
    lastName: 'Johnson',
    email: 'ava.johnson@example.com',
    mobile: '4155550101',
  },
  {
    firstName: 'Liam',
    lastName: 'Smith',
    email: 'liam.smith@example.com',
    mobile: '4155550102',
  },
  {
    firstName: 'Noah',
    lastName: 'Williams',
    email: 'noah.williams@example.com',
    mobile: '4155550103',
  },
];

const DEMO_STATUSES = [
  JobApplicationStatusEnum.DRAFT,
  JobApplicationStatusEnum.APPLIED,
  JobApplicationStatusEnum.SHORTLISTED,
  JobApplicationStatusEnum.HIRED,
  JobApplicationStatusEnum.REJECTED,
];

const REMARK_BY_STATUS: Partial<Record<JobApplicationStatusEnum, string>> = {
  [JobApplicationStatusEnum.HIRED]:
    'Great interview, moving forward with offer.',
  [JobApplicationStatusEnum.REJECTED]:
    'Not enough relevant experience for this role.',
};

const REVIEWED_STATUSES = new Set([
  JobApplicationStatusEnum.SHORTLISTED,
  JobApplicationStatusEnum.HIRED,
  JobApplicationStatusEnum.REJECTED,
]);

/**
 * Creates a demo "Candidate" role, a few demo applicant contacts, and one
 * job application per status (draft/applied/shortlisted/hired/rejected)
 * against existing seeded jobs, so the Admin Job Application APIs have
 * data to list, filter, and update out of the box.
 * Re-runnable: skips applicants/applications that already exist.
 */
export class JobApplicationSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const roleRepository = dataSource.getRepository(RoleEntity);
    const contactRepository = dataSource.getRepository(ContactEntity);
    const jobRepository = dataSource.getRepository(JobEntity);
    const jobApplicationRepository =
      dataSource.getRepository(JobApplicationEntity);

    const jobs = await jobRepository.find({ take: DEMO_STATUSES.length });

    if (jobs.length === 0) {
      console.log(
        '[JobApplicationSeeder] No jobs found, skipping. Run the job seeder first.',
      );
      return;
    }

    const role = await this.findOrCreateCandidateRole(roleRepository);
    const contacts = await this.findOrCreateApplicants(
      contactRepository,
      role.roleId,
    );

    for (let i = 0; i < DEMO_STATUSES.length; i += 1) {
      const job = jobs[i % jobs.length];
      const contact = contacts[i % contacts.length];
      const status = DEMO_STATUSES[i];

      const existing = await jobApplicationRepository.findOne({
        where: { jobId: job.jobId, contactId: contact.contactId, status },
      });

      if (existing) {
        continue;
      }

      const application = new JobApplicationEntity();
      application.contactId = contact.contactId;
      application.jobId = job.jobId;
      application.firstName = contact.firstName;
      application.lastName = contact.lastName;
      application.hasWorkedHereBefore = false;
      application.socialSecurityNumber = '000-00-0000';
      application.primaryMobileCountryCode = '1';
      application.primaryMobile = contact.mobile;
      application.isAuthorizedToWork = true;
      application.willingToRelocate = i % 2 === 0;
      application.yearsOfExperience = 2 + i;
      application.coverLetter = `I am excited to apply for the ${job.title} position and believe my experience makes me a strong fit.`;
      application.agreeToTerms = true;
      application.eSignature = `${contact.firstName} ${contact.lastName}`;
      application.status = status;
      application.appliedAt =
        status === JobApplicationStatusEnum.DRAFT ? null : new Date();
      application.reviewedAt = REVIEWED_STATUSES.has(status)
        ? new Date()
        : null;
      application.remark = REMARK_BY_STATUS[status] ?? null;

      await jobApplicationRepository.save(application);
    }
  }

  private async findOrCreateCandidateRole(repository: Repository<RoleEntity>) {
    const existing = await repository.findOne({
      where: { name: 'Candidate' },
    });

    if (existing) {
      return existing;
    }

    const role = new RoleEntity();
    role.name = 'Candidate';
    role.description = 'Public job applicant';
    role.priority = 0;
    role.isSystemDefined = true;

    return repository.save(role);
  }

  private async findOrCreateApplicants(
    repository: Repository<ContactEntity>,
    roleId: string,
  ) {
    const contacts: ContactEntity[] = [];

    for (const applicant of DEMO_APPLICANTS) {
      let contact = await repository.findOne({
        where: { email: applicant.email },
      });

      if (!contact) {
        contact = new ContactEntity();
        contact.firstName = applicant.firstName;
        contact.lastName = applicant.lastName;
        contact.email = applicant.email;
        contact.mobileCountryCode = '1';
        contact.mobile = applicant.mobile;
        contact.passwordHash = await argon2.hash('Demo@12345');
        contact.roleId = roleId;

        contact = await repository.save(contact);
      }

      contacts.push(contact);
    }

    return contacts;
  }
}
