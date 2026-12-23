import { DeepPartial } from 'typeorm';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import type { SubmitJobApplicationDto } from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationStatusEnum } from '@/job/types';
import { BaseAddressRequestWithoutLabelDto } from '@/shared/dto';
import { FileMetadata } from '@/shared/types';

// Candidate fields normalized from a parsed resume that may be persisted
// onto a job application — see ResumeService.applyCandidateFields and
// JobApplicationRepository.replaceDuplicatesAndUpdateCandidateFields.
// What checkIsComplete needs to tell whether an application can be
// submitted: its applicant fields and whether it has a resume.
export type JobApplicationCompletenessInput = Record<
  keyof SubmitJobApplicationDto,
  string | null | undefined
> & { hasResume: boolean };

// What the contact sync reads from an application: the applicant fields a
// contact is created or filled in from, and the lists and address copied to
// it. The apply form and the resume upload both pass their application.
export type ContactSyncApplication = Pick<
  JobApplicationEntity,
  | 'jobApplicationId'
  | 'contactId'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'primaryMobile'
  | 'alternateMobile'
  | 'gender'
  | 'linkedinUrl'
  | 'dob'
  | 'educations'
  | 'employmentHistories'
  | 'certifications'
  | 'address'
>;

export type SyncCandidateParams = {
  contact: ContactEntity;
  application: ContactSyncApplication;
};

export type UpdateCandidateFieldsInput = Partial<
  Pick<
    JobApplicationEntity,
    | 'contactId'
    | 'firstName'
    | 'middleName'
    | 'lastName'
    | 'email'
    | 'primaryMobile'
    | 'alternateMobile'
    | 'linkedinUrl'
    | 'yearsOfExperience'
    | 'dob'
    | 'city'
    | 'state'
    | 'country'
    | 'postalCode'
  >
> &
  // Saved through the application's relations, as new rows.
  DeepPartial<Pick<JobApplicationEntity, 'educations' | 'employmentHistories'>>;

// Fields used to create a JobApplication — see JobApplicationsService.create
// and JobApplicationRepository.create. POST /job-applications/resume only
// requires the resume file and jobId (see UploadResumeDto); every candidate
// field is filled in afterwards from the parsed resume via
// UpdateCandidateFieldsInput, not supplied at creation. The application stays
// a draft until the candidate submits it.
export interface CreateJobApplicationInput {
  jobId: string;
  // The logged-in candidate, when there is one.
  contactId?: string;
  status: JobApplicationStatusEnum;
}

// Set when the candidate submits the application. Once it is no longer a
// draft the candidate can't change it or its screening answers.
export interface JobApplicationSubmission {
  status: JobApplicationStatusEnum;
  appliedAt: Date;
}

// A new upload, or a profile document's already-stored file (reused as is).
export type ApplicationFile = Express.Multer.File | FileMetadata;

export type AttachFilesFunction = (
  jobApplication: JobApplicationEntity,
  resume?: ApplicationFile,
  coverLetter?: ApplicationFile,
) => Promise<void>;

// Attachments already uploaded for a draft update, to become its current
// resume / cover letter.
export type DraftUpdateAttachments = {
  resumeId?: string;
  coverLetterId?: string;
};

// Throws when the application can no longer be changed.
export type CheckIsDraftFunction = (
  jobApplication: JobApplicationEntity,
) => void;

export type DraftUpdateResult = {
  jobApplication: JobApplicationEntity;
  // The previous resume / cover letter the update replaced, for the caller
  // to delete once the update is saved.
  replacedAttachmentIds: string[];
  // The contact the update linked the application to, when asked to link.
  linkedContactId: string | null;
};

export type CreateJobApplicationAddressFunction = (
  jobApplicationId: string,
  address: BaseAddressRequestWithoutLabelDto,
) => Promise<JobApplicationAddressEntity>;

export type FindOneJobApplication = {
  jobApplicationId?: string | null;
  ignoreId?: string | null;
  jobId?: string | null;
  email?: string | null;
  primaryMobile?: string | null;
};

// Another application to the same job with the same email or mobile is a
// conflict — see JobApplicationRepository.findConflicting.
export type JobApplicationConflictInput = Omit<
  FindOneJobApplication,
  'jobApplicationId'
>;

export type JobApplicationTokenPayload = {
  id: string;
};
