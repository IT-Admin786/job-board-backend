import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';

import { ContactEntity } from '@/auth/contacts/entity';
import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivitiesService } from '@/job/job-application-activities/service';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import {
  ApplicantDetailsResponseDto,
  ApplicantScreeningAnswersResponseDto,
  ApplicantWithDocumentsResponseDto,
  CreateJobApplicationDto,
  FindApplicantDocumentsDto,
  FindApplicantsDto,
  FindJobApplicationDto,
  FindRecentApplicantsDto,
  UpdateJobApplicationDto,
  UpdateJobApplicationStatusDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import { JobApplicationRepository } from '@/job/job-application/repository';
import {
  JobApplicationConflictInput,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { JobScreeningQuestionsService } from '@/job/job-screening-questions/service';
import { JobsService } from '@/job/jobs/service';
import { isEmployerJobOwner } from '@/job/jobs/utils';
import { JobApplicationStatusEnum, ResumeParseStatusEnum } from '@/job/types';
import { FileUploadService } from '@/shared/modules';
import { FileUploadFolderEnum } from '@/shared/types';
import { capitalize } from '@/shared/utils';
import { JobApplicationNotificationsService } from './job-application-notifications.service';

@Injectable()
export class JobApplicationsService {
  private readonly logger = new Logger(JobApplicationsService.name);

  constructor(
    private readonly jobApplicationRepository: JobApplicationRepository,
    private readonly jobsService: JobsService,
    private readonly fileUploadService: FileUploadService,
    private readonly jobAttachmentsService: JobAttachmentsService,
    private readonly jobScreeningQuestionsService: JobScreeningQuestionsService,
    private readonly jobApplicationActivitiesService: JobApplicationActivitiesService,
    private readonly jobApplicationNotificationsService: JobApplicationNotificationsService,
  ) {}

  /**
   * jobId must reference an existing job (404 otherwise). Every candidate
   * field is filled in afterwards from the parsed resume — see
   * ResumeService.uploadAndParse — not supplied at creation.
   */
  async create(jobId: string) {
    await this.findJobById(jobId);

    const jobApplication = await this.jobApplicationRepository.create({
      jobId,
      status: JobApplicationStatusEnum.APPLIED,
      appliedAt: new Date(),
    });

    await this.jobApplicationActivitiesService.record({
      jobApplicationId: jobApplication.jobApplicationId,
      activityType: JobApplicationActivityTypeEnum.APPLIED,
      description: 'Application received',
    });

    return jobApplication;
  }

  async saveJobApplication(
    dto: CreateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    await this.jobsService.findById(dto.jobId);
    await this.checkForConflict({
      jobId: dto.jobId,
      email: dto.email,
      primaryMobile: dto.primaryMobile,
    });

    return this.jobApplicationRepository.createPublic(
      dto,
      this.attachFiles.bind(this),
      resume,
      coverLetter,
    );
  }

  async updateJobApplication(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    const existing = await this.findOneOrFail(jobApplicationId);

    // The dto is partial, so check against the values the application will
    // have after the update rather than only the fields being sent.
    await this.checkForConflict({
      jobId: existing.jobId,
      email: dto.email ?? existing.email,
      primaryMobile: dto.primaryMobile ?? existing.primaryMobile,
      ignoreId: jobApplicationId,
    });

    const jobApplication = await this.jobApplicationRepository.updatePublic(
      jobApplicationId,
      dto,
      this.attachFiles.bind(this),
      resume,
      coverLetter,
    );

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    // The application already exists from the resume upload (autofill), so
    // this update is the candidate submitting it.
    await this.jobApplicationNotificationsService.notifySubmitted(
      await this.findOneOrFail(jobApplicationId),
    );

    return jobApplication;
  }

  async countApplicants(jobId: string) {
    return this.jobApplicationRepository.countApplicants(jobId);
  }

  async findAll(dto: FindJobApplicationDto) {
    const [data, total] = await this.jobApplicationRepository.findAll(dto);

    return { data, total };
  }

  // Applicants to the employer's jobs: those of their school plus every job
  // they posted.
  async findRecentApplicants(
    employer: ContactEntity,
    dto: FindRecentApplicantsDto,
  ) {
    const [data, total] =
      await this.jobApplicationRepository.findRecentApplicants(
        await this.jobsService.getEmployerJobOwner(employer),
        dto,
      );

    return { data, total };
  }

  // Same job scoping as findRecentApplicants.
  async findApplicants(employer: ContactEntity, dto: FindApplicantsDto) {
    if (dto.dateFrom && dto.dateTo && dto.dateFrom > dto.dateTo) {
      throw new BadRequestException('dateFrom must not be after dateTo');
    }

    const [data, total] = await this.jobApplicationRepository.findApplicants(
      await this.jobsService.getEmployerJobOwner(employer),
      dto,
    );

    return { data, total };
  }

  // Same job scoping as findApplicants: an application to another employer's
  // job (or a draft) is reported as not found rather than forbidden, so its
  // existence isn't revealed.
  async findApplicantDetails(
    employer: ContactEntity,
    jobApplicationId: string,
  ): Promise<ApplicantDetailsResponseDto> {
    const jobApplication =
      await this.jobApplicationRepository.findApplicantDetails(
        await this.jobsService.getEmployerJobOwner(employer),
        jobApplicationId,
      );

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    // contact is only joined for the profile picture.
    const { contact, yearsOfExperience, ...details } = jobApplication;

    return {
      ...details,
      // Postgres decimals are returned as strings.
      yearsOfExperience: yearsOfExperience as unknown as string | null,
      profilePicture: contact?.profileUrl ?? null,
      resume: jobApplication.resume ?? null,
      coverLetter: jobApplication.coverLetter ?? null,
      reviewer: jobApplication.reviewer ?? null,
    };
  }

  // Same school scoping as findApplicantDetails. Questions are returned with
  // their options, ideal answers and the applicant's answers (null when
  // unanswered). A question is matched when every applicant answer is ideal
  // (isIdeal is set when the answer is stored). It is not evaluated (isMatched
  // null) when unanswered or when it has no ideal answer or numeric range.
  async findApplicantScreeningAnswers(
    employer: ContactEntity,
    jobApplicationId: string,
  ): Promise<ApplicantScreeningAnswersResponseDto> {
    const jobApplication = await this.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    const loadedQuestions = await this.jobScreeningQuestionsService.findByJobId(
      jobApplication.jobId,
      jobApplicationId,
    );

    const questions = loadedQuestions.map(
      ({ applicationAnswers, ...question }) => {
        const answers = applicationAnswers ?? [];
        const hasIdealAnswer =
          question.idealAnswers.length > 0 ||
          question.minValue !== null ||
          question.maxValue !== null;

        return {
          ...question,
          applicantAnswers: answers.length ? answers : null,
          isMatched:
            answers.length && hasIdealAnswer
              ? answers.every(({ isIdeal }) => isIdeal)
              : null,
        };
      },
    );

    const { matchedQuestions, unmatchedQuestions } = questions.reduce(
      (counts, { isMatched }) => {
        if (isMatched === true) {
          counts.matchedQuestions++;
        } else if (isMatched === false) {
          counts.unmatchedQuestions++;
        }

        return counts;
      },
      { matchedQuestions: 0, unmatchedQuestions: 0 },
    );

    const totalApplicableQuestions = matchedQuestions + unmatchedQuestions;

    return {
      jobApplicationId,
      matchScore: {
        percentage: totalApplicableQuestions
          ? Math.round((matchedQuestions / totalApplicableQuestions) * 100)
          : null,
        matchedQuestions,
        unmatchedQuestions,
        notEvaluatedQuestions: questions.length - totalApplicableQuestions,
        totalApplicableQuestions,
      },
      questions,
    };
  }

  // Every applicant of the employer's jobs (same job scoping as
  // findApplicants) with their current resume, cover letter and
  // certifications.
  async findApplicantsWithDocuments(
    employer: ContactEntity,
    dto: FindApplicantDocumentsDto,
  ): Promise<{ data: ApplicantWithDocumentsResponseDto[]; total: number }> {
    const [applications, total] =
      await this.jobApplicationRepository.findApplicantsWithDocuments(
        await this.jobsService.getEmployerJobOwner(employer),
        dto,
      );

    const data = plainToInstance(
      ApplicantWithDocumentsResponseDto,
      applications,
      { excludeExtraneousValues: true },
    );

    return { data, total };
  }

  // Same school scoping as findApplicantDetails.
  async findApplicantActivities(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: FindJobApplicationActivityDto,
  ) {
    await this.findEmployerApplicationOrFail(employer, jobApplicationId);

    return this.jobApplicationActivitiesService.findAll(jobApplicationId, dto);
  }

  // Same scope as findApplicantDetails (EMPLOYER_JOB_SCOPE): the job is at
  // the employer's school, or the employer posted it, which covers an
  // employer without a school. An application outside it (or a draft) is
  // reported as not found rather than forbidden, so its existence isn't
  // revealed. Also used by JobApplicationNotesService to scope notes.
  async findEmployerApplicationOrFail(
    employer: ContactEntity,
    jobApplicationId: string,
  ) {
    const owner = await this.jobsService.getEmployerJobOwner(employer);
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);
    const isEmployerJob =
      !!jobApplication && isEmployerJobOwner(owner, jobApplication.job);

    if (
      !jobApplication ||
      !isEmployerJob ||
      jobApplication.status === JobApplicationStatusEnum.DRAFT
    ) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  async findById(jobApplicationId: string) {
    return this.findOneOrFail(jobApplicationId);
  }

  // Used by ResumeService.applyCandidateFields: an earlier application for
  // the same job with the same parsed email or primary mobile is replaced
  // by this one. The old resume files are only deleted from storage once
  // the database change has committed, and best effort — a storage failure
  // leaves an orphaned file rather than failing the upload.
  async replaceDuplicatesAndUpdateCandidateFields(
    jobApplicationId: string,
    jobId: string,
    fields: UpdateCandidateFieldsInput,
  ) {
    const removedAttachmentUrls =
      await this.jobApplicationRepository.runReplaceDuplicates(
        jobApplicationId,
        jobId,
        fields,
      );

    if (removedAttachmentUrls.length === 0) {
      return;
    }

    await this.fileUploadService
      .deleteMany(removedAttachmentUrls)
      .catch((error) => {
        this.logger.warn(
          `Failed to delete replaced job application files: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
  }

  async updateStatus(
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findOneOrFail(jobApplicationId);

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: jobApplication.reviewedAt ?? new Date(),
    });

    await this.recordStatusUpdateActivities(jobApplication, dto);
    await this.jobApplicationNotificationsService.notifyStatusChanged(
      jobApplication,
      dto.status,
    );

    return this.findById(jobApplicationId);
  }

  // Employer side of updateStatus: same logic, scoped to the employer's
  // school (404 otherwise) and the activities are attributed to the employer.
  async updateApplicantStatus(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: UpdateJobApplicationStatusDto,
  ) {
    const jobApplication = await this.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    await this.jobApplicationRepository.updateStatus(jobApplicationId, {
      status: dto.status,
      remark: dto.remark ?? jobApplication.remark,
      reviewedAt: jobApplication.reviewedAt ?? new Date(),
    });

    await this.recordStatusUpdateActivities(
      jobApplication,
      dto,
      employer.contactId,
    );
    await this.jobApplicationNotificationsService.notifyStatusChanged(
      jobApplication,
      dto.status,
    );

    return this.findById(jobApplicationId);
  }

  // performedBy is null for the admin API, which has no logged-in contact.
  private async recordStatusUpdateActivities(
    jobApplication: JobApplicationEntity,
    dto: UpdateJobApplicationStatusDto,
    performedBy: string | null = null,
  ) {
    const { jobApplicationId } = jobApplication;

    if (!jobApplication.reviewedAt) {
      await this.jobApplicationActivitiesService.record({
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.REVIEWED,
        description: 'Application reviewed',
        performedBy,
      });
    }

    if (jobApplication.status !== dto.status) {
      await this.jobApplicationActivitiesService.record({
        jobApplicationId,
        activityType: JobApplicationActivityTypeEnum.STATUS_CHANGED,
        description: `Moved to ${capitalize(dto.status)}`,
        performedBy,
      });
    }
  }

  private async findOneOrFail(jobApplicationId: string) {
    const jobApplication =
      await this.jobApplicationRepository.findById(jobApplicationId);

    if (!jobApplication) {
      throw new NotFoundException('Job-application not found');
    }

    return jobApplication;
  }

  private async findJobById(jobId: string) {
    const job = await this.jobsService.findById(jobId);

    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  // Uploads the given resume/cover letter, replacing any existing one, and
  // links the created attachments onto the entity (unsaved).
  private async attachFiles(
    jobApplication: JobApplicationEntity,
    resume?: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    if (resume) {
      jobApplication.resumeId = await this.replaceAttachment(
        jobApplication.jobApplicationId,
        jobApplication.resumeId,
        resume,
        FileUploadFolderEnum.RESUMES,
      );
    }

    if (coverLetter) {
      jobApplication.coverLetterId = await this.replaceAttachment(
        jobApplication.jobApplicationId,
        jobApplication.coverLetterId,
        coverLetter,
        FileUploadFolderEnum.COVER_LETTERS,
      );
    }
  }

  // The current attachment is only soft deleted once the new upload has
  // succeeded, so a failed upload keeps the existing file.
  private async replaceAttachment(
    jobApplicationId: string,
    currentAttachmentId: string | null,
    file: Express.Multer.File,
    folder: FileUploadFolderEnum,
  ) {
    const newAttachmentId = await this.uploadAttachment(
      jobApplicationId,
      file,
      folder,
    );

    if (!newAttachmentId) {
      return currentAttachmentId;
    }

    if (currentAttachmentId) {
      await this.jobAttachmentsService.softDelete(currentAttachmentId);
    }

    return newAttachmentId;
  }

  private async uploadAttachment(
    jobApplicationId: string,
    file: Express.Multer.File,
    folder: FileUploadFolderEnum,
  ) {
    const uploadResult = await this.fileUploadService.upload(file, folder);

    if (!uploadResult.url) {
      return null;
    }

    const attachment = await this.jobAttachmentsService.create({
      jobApplicationId,
      name: file.originalname,
      attachmentUrl: uploadResult.url,
      mimeType: uploadResult.mimeType,
      size: uploadResult.size,
      status: ResumeParseStatusEnum.UPLOADED,
    });

    return attachment.jobAttachmentId;
  }

  private async checkForConflict(input: JobApplicationConflictInput) {
    const jobApplication =
      await this.jobApplicationRepository.findConflicting(input);

    if (jobApplication) {
      throw new ConflictException('Job application already exists');
    }
  }
}
