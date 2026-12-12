import type { DataSource, EntityManager } from 'typeorm';
import type { Seeder } from 'typeorm-extension';

import { ContactEntity } from '@/auth/contacts/entity';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CANDIDATES } from '@/database/data/contacts.data';
import { JOB_APPLICATIONS } from '@/database/data/job-applications.data';
import { JobApplicationSeed } from '@/database/types/seed-data';
import {
  addDays,
  buildCandidateEmail,
  PLACEHOLDER_PDF_URL,
} from '@/database/utils/seed-helpers';
import { ApplicationLanguageEntity } from '@/job/entity/application-languages.entity';
import { JobCertificationEntity } from '@/job/entity/job-certifications.entity';
import { JobReferenceEntity } from '@/job/entity/job-references.entity';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import { JobApplicationNoteEntity } from '@/job/job-application-notes/entity';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobAttachmentEntity } from '@/job/job-attachments/entity';
import { JobEducationEntity } from '@/job/job-educations/entity';
import { JobEmploymentHistoryEntity } from '@/job/job-employment-histories/entity';
import { JobEntity } from '@/job/jobs/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { PreferredContactMethod } from '@/shared/types';
import { fullName } from '@/shared/utils';

const HOUR_MS = 60 * 60 * 1000;

const REVIEWED_STATUSES = new Set([
  JobApplicationStatusEnum.SHORTLISTED,
  JobApplicationStatusEnum.HIRED,
  JobApplicationStatusEnum.REJECTED,
]);

const CONTACT_METHODS = [
  PreferredContactMethod.EMAIL,
  PreferredContactMethod.BOTH,
  PreferredContactMethod.MOBILE,
];

/**
 * Creates the job applications in job-applications.data.ts. Each one is a
 * snapshot of the candidate's profile at the time they applied (address,
 * education, employment, languages, certifications, references), with a
 * resume (and optional cover letter), the activity timeline the API would
 * have recorded and the employer's hiring notes.
 * Re-runnable: skips an application if the candidate already applied to the
 * job.
 */
export class JobApplicationSeeder implements Seeder {
  async run(dataSource: DataSource) {
    const emailByCandidate = new Map(
      CANDIDATES.map((candidate, index) => [
        fullName(candidate.firstName, candidate.lastName),
        buildCandidateEmail(candidate, index),
      ]),
    );

    for (const [index, seed] of JOB_APPLICATIONS.entries()) {
      const email = emailByCandidate.get(seed.candidate);
      const job = await dataSource
        .getRepository(JobEntity)
        .findOne({ where: { title: seed.job } });
      const contact =
        email !== undefined
          ? await dataSource.getRepository(ContactEntity).findOne({
              where: { emails: { email } },
              relations: {
                emails: true,
                mobiles: true,
                addresses: true,
                educations: true,
                employmentHistories: true,
                languages: true,
                references: true,
                certifications: { areaType: true },
              },
            })
          : null;

      if (job === null || contact === null || email === undefined) {
        console.warn(
          `[WARN] Job or candidate missing, skipping application "${seed.candidate}" -> "${seed.job}"`,
        );
        continue;
      }

      const existing = await dataSource
        .getRepository(JobApplicationEntity)
        .exists({ where: { jobId: job.jobId, email } });

      if (existing) {
        continue;
      }

      await dataSource.transaction((manager) =>
        this.createApplication(manager, seed, index, job, contact, email),
      );
    }
  }

  // eslint-disable-next-line complexity -- builds one full seeded application
  private async createApplication(
    manager: EntityManager,
    seed: JobApplicationSeed,
    index: number,
    job: JobEntity,
    contact: ContactEntity,
    email: string,
  ) {
    const isDraft = seed.status === JobApplicationStatusEnum.DRAFT;
    const isReviewed = REVIEWED_STATUSES.has(seed.status);
    const submittedAt = this.submittedAt(seed.daysAgo, job.postedOn);
    const reviewedAt = isReviewed
      ? this.notAfterNow(addDays(submittedAt, 2 + (index % 4)))
      : null;
    const homeAddress = contact.addresses?.[0];
    const currentJob = contact.employmentHistories?.find(
      (history) => history.currentlyWorking === true,
    );
    const name = fullName(contact.firstName, contact.lastName);

    const application = await manager.save(
      manager.create(JobApplicationEntity, {
        contactId: contact.contactId,
        jobId: job.jobId,
        firstName: contact.firstName,
        lastName: contact.lastName,
        email,
        primaryMobile: contact.mobiles?.[0]?.mobile ?? null,
        gender: contact.gender,
        dob: contact.dob,
        city: homeAddress?.city ?? null,
        state: homeAddress?.state ?? null,
        country: homeAddress?.country ?? null,
        postalCode: homeAddress?.zipCode ?? null,
        hasWorkedHereBefore: currentJob?.schoolId === job.schoolId,
        isAuthorizedToWork: true,
        willingToRelocate: index % 3 === 0,
        yearsOfExperience: this.yearsOfExperience(contact),
        referralSource: seed.referralSource ?? null,
        preferredContactMethod: CONTACT_METHODS[index % CONTACT_METHODS.length],
        agreeToTerms: !isDraft,
        eSignature: isDraft ? null : name,
        status: seed.status,
        appliedAt: isDraft ? null : submittedAt,
        reviewedAt,
        reviewedBy: isReviewed ? job.managerId : null,
        remark: seed.remark ?? null,
        createdAt: submittedAt,
      }),
    );
    const jobApplicationId = application.jobApplicationId;

    await this.copyProfile(manager, jobApplicationId, contact);
    await this.attachDocuments(
      manager,
      application,
      name,
      seed.coverLetter ?? false,
    );

    if (!isDraft) {
      await this.createTimeline(
        manager,
        application,
        seed,
        job,
        submittedAt,
        reviewedAt,
      );
    }
  }

  /** Snapshot of the candidate's profile, as the apply flow stores it. */
  private async copyProfile(
    manager: EntityManager,
    jobApplicationId: string,
    contact: ContactEntity,
  ) {
    const address = contact.addresses?.[0];

    if (address !== undefined) {
      await manager.save(
        manager.create(JobApplicationAddressEntity, {
          jobApplicationId,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          city: address.city,
          state: address.state,
          stateCode: address.stateCode,
          country: address.country,
          countryCode: address.countryCode,
          zipCode: address.zipCode,
          location: address.location,
        }),
      );
    }

    await manager.save(
      (contact.educations ?? []).map((education) =>
        manager.create(JobEducationEntity, {
          jobApplicationId,
          educationLevel: education.educationLevel,
          typeOfSchool: education.typeOfSchool,
          typeOfSchoolId: education.typeOfSchoolId,
          nameOfSchool: education.nameOfSchool,
          address: education.address,
          state: education.state,
          graduationDate: education.graduationDate,
          isCurrentlyPersuing: education.isCurrentlyPersuing,
          degree: education.degree,
          gpa: education.gpa,
        }),
      ),
    );

    await manager.save(
      (contact.employmentHistories ?? []).map((history) =>
        manager.create(JobEmploymentHistoryEntity, {
          jobApplicationId,
          schoolId: history.schoolId,
          schoolName: history.schoolName,
          title: history.title,
          employerName: history.employerName,
          employerAddressLine1: history.employerAddressLine1,
          employerAddressLine2: history.employerAddressLine2,
          employerCity: history.employerCity,
          employerState: history.employerState,
          employerZipcode: history.employerZipcode,
          employerMobile: history.employerMobile,
          employerEmail: history.employerEmail,
          supervisorName: history.supervisorName,
          supervisorMobile: history.supervisorMobile,
          supervisorEmail: history.supervisorEmail,
          fromDate: history.fromDate,
          toDate: history.toDate,
          currentlyWorking: history.currentlyWorking,
          canContactEmployer: history.canContactEmployer,
          reasonForLeaving: history.reasonForLeaving,
          description: history.description,
        }),
      ),
    );

    await manager.save(
      (contact.languages ?? []).map((language) =>
        manager.create(ApplicationLanguageEntity, {
          jobApplicationId,
          languageName: language.languageName,
          speakingAbility: language.speakingAbility,
          readingAbility: language.readingAbility,
          writingAbility: language.writingAbility,
        }),
      ),
    );

    await manager.save(
      (contact.certifications ?? []).map((certification) =>
        manager.create(JobCertificationEntity, {
          jobApplicationId,
          certificationArea: certification.certificationArea,
          certificationAreaId: certification.certificationAreaId,
          // areaType is typed as set, but deleting the type sets it to null.
          certificationAreaTypeId:
            (certification.areaType as CertificationAreaTypeEntity | null)
              ?.certificationAreaTypeId ?? null,
          certificateId: certification.certificateId,
          issueDate: certification.issueDate,
          expirationDate: certification.expirationDate,
          doesNotExpire: certification.doesNotExpire,
          address: certification.address,
        }),
      ),
    );

    await manager.save(
      (contact.references ?? []).map((reference) =>
        manager.create(JobReferenceEntity, {
          jobApplicationId,
          label: reference.label,
          firstName: reference.firstName,
          lastName: reference.lastName,
          title: reference.title,
          relationship: reference.relationship,
          email: reference.email,
          mobile: reference.mobile,
          addressLine1: reference.addressLine1,
          addressLine2: reference.addressLine2,
          city: reference.city,
          state: reference.state,
          stateCode: reference.stateCode,
          country: reference.country,
          countryCode: reference.countryCode,
          zipCode: reference.zipCode,
          location: reference.location,
          fromDate: reference.fromDate,
          toDate: reference.toDate,
          referenceLetter: reference.referenceLetter,
        }),
      ),
    );
  }

  private async attachDocuments(
    manager: EntityManager,
    application: JobApplicationEntity,
    name: string,
    withCoverLetter: boolean,
  ) {
    const fileStem = name.replace(/[^A-Za-z]+/g, '_');
    const resume = await manager.save(
      manager.create(JobAttachmentEntity, {
        jobApplicationId: application.jobApplicationId,
        name: `${fileStem}_Resume.pdf`,
        attachmentUrl: PLACEHOLDER_PDF_URL,
        mimeType: 'application/pdf',
        size: 13264,
      }),
    );
    const coverLetter = withCoverLetter
      ? await manager.save(
          manager.create(JobAttachmentEntity, {
            jobApplicationId: application.jobApplicationId,
            name: `${fileStem}_Cover_Letter.pdf`,
            attachmentUrl: PLACEHOLDER_PDF_URL,
            mimeType: 'application/pdf',
            size: 13264,
          }),
        )
      : null;

    await manager.update(
      JobApplicationEntity,
      { jobApplicationId: application.jobApplicationId },
      {
        resumeId: resume.jobAttachmentId,
        coverLetterId: coverLetter?.jobAttachmentId ?? null,
      },
    );
  }

  /**
   * Activity history (matching the descriptions JobApplicationsService and
   * JobApplicationNotesService record) plus the employer's notes.
   */
  private async createTimeline(
    manager: EntityManager,
    application: JobApplicationEntity,
    seed: JobApplicationSeed,
    job: JobEntity,
    submittedAt: Date,
    reviewedAt: Date | null,
  ) {
    const jobApplicationId = application.jobApplicationId;
    const activity = (
      activityType: JobApplicationActivityTypeEnum,
      description: string,
      createdAt: Date,
      status: JobApplicationStatusEnum | null = null,
      performedBy: string | null = null,
    ) =>
      manager.create(JobApplicationActivityEntity, {
        jobApplicationId,
        activityType,
        description,
        status,
        performedBy,
        createdAt,
      });

    const activities = [
      activity(
        JobApplicationActivityTypeEnum.APPLIED,
        'Application received',
        submittedAt,
        JobApplicationStatusEnum.APPLIED,
      ),
    ];

    if (reviewedAt !== null) {
      activities.push(
        activity(
          JobApplicationActivityTypeEnum.REVIEWED,
          'Application reviewed',
          reviewedAt,
        ),
      );

      if (seed.status === JobApplicationStatusEnum.HIRED) {
        activities.push(
          activity(
            JobApplicationActivityTypeEnum.STATUS_CHANGED,
            'Moved to Shortlisted',
            reviewedAt,
            JobApplicationStatusEnum.SHORTLISTED,
          ),
        );
      }

      activities.push(
        activity(
          JobApplicationActivityTypeEnum.STATUS_CHANGED,
          `Moved to ${seed.status.charAt(0).toUpperCase()}${seed.status.slice(1)}`,
          this.notAfterNow(
            new Date(
              reviewedAt.getTime() +
                (seed.status === JobApplicationStatusEnum.HIRED ? 72 : 1) *
                  HOUR_MS,
            ),
          ),
          seed.status,
        ),
      );
    }

    // Notes are written by the school's employer, so only jobs with one.
    if (job.managerId !== null) {
      for (const [noteIndex, note] of (seed.notes ?? []).entries()) {
        const notedAt = this.notAfterNow(
          new Date(submittedAt.getTime() + (noteIndex + 1) * 20 * HOUR_MS),
        );

        await manager.save(
          manager.create(JobApplicationNoteEntity, {
            jobApplicationId,
            note,
            createdBy: job.managerId,
            createdAt: notedAt,
          }),
        );
        activities.push(
          activity(
            JobApplicationActivityTypeEnum.NOTE_ADDED,
            'Note added',
            notedAt,
            null,
            job.managerId,
          ),
        );
      }
    }

    await manager.save(activities);
  }

  /** daysAgo, but never before the job was posted. */
  private submittedAt(daysAgo: number, postedOn: Date | null) {
    const submittedAt = new Date(Date.now() - daysAgo * 24 * HOUR_MS);
    const earliest =
      postedOn !== null ? addDays(new Date(postedOn), 1) : submittedAt;

    return this.notAfterNow(submittedAt < earliest ? earliest : submittedAt);
  }

  private notAfterNow(date: Date) {
    const now = new Date();

    return date > now ? now : date;
  }

  private yearsOfExperience(contact: ContactEntity) {
    const earliest = (contact.employmentHistories ?? [])
      .map((history) => new Date(history.fromDate).getTime())
      .sort((a, b) => a - b)
      .at(0);

    if (earliest === undefined || Number.isNaN(earliest)) {
      return null;
    }

    return String(
      Math.max(1, Math.round((Date.now() - earliest) / (365 * 24 * HOUR_MS))),
    );
  }
}
