import type {
  CreateJobApplicationDto,
  CreatePublicJobCertificationDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationStatusEnum } from '@/job/types';

// Candidate fields normalized from a parsed resume that may be persisted
// onto a job application — see ResumeService.applyCandidateFields and
// JobApplicationRepository.updateCandidateFields.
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
// UpdateCandidateFieldsInput, not supplied at creation.
export interface CreateJobApplicationInput {
  jobId: string;
  status: JobApplicationStatusEnum;
  appliedAt: Date;
}

export enum PreferredContactMethod {
  EMAIL = 'email',
  MOBILE = 'mobile',
  BOTH = 'both',
}

// Certification payload after JobApplicationsService has looked up the
// certification area — the area name is denormalized onto job_certifications.
export type JobCertificationInput = CreatePublicJobCertificationDto & {
  certificationArea: string;
};

export type SaveJobApplicationInput = Omit<
  CreateJobApplicationDto,
  'certifications'
> & {
  certifications?: JobCertificationInput[];
};

export type UpdateJobApplicationInput = Omit<
  UpdateJobApplicationDto,
  'certifications'
> & {
  certifications?: JobCertificationInput[];
};
