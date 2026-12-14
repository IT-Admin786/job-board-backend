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
>;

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
