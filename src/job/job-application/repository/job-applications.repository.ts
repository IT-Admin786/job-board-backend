import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, Repository } from 'typeorm';

import {
  CreateJobApplicationDto,
  FindJobApplicationDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  CreateJobApplicationInput,
  JobApplicationStatusUpdate,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { JobAttachmentsService } from '@/job/job-attachments/service';
import { JobApplicationStatusEnum, ResumeParseStatusEnum } from '@/job/types';
import {
  COVER_LETTER_STORAGE_FOLDER,
  RESUME_STORAGE_FOLDER,
} from '@/shared/constants';
import { FileUploadService } from '@/shared/modules';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationRepository {
  constructor(
    @InjectRepository(JobApplicationEntity, 'postgres')
    private readonly repository: Repository<JobApplicationEntity>,
    private readonly fileUploadService: FileUploadService,
    private readonly jobAttachmentsService: JobAttachmentsService,
  ) {}

  async countApplicants(jobId: string) {
    return this.repository.count({
      where: {
        jobId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
    });
  }

  async findAll(dto: FindJobApplicationDto) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (dto.search) {
      const search = `%${dto.search}%`;

      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.orWhere('jobApplication.firstName ILIKE :search', { search })
            .orWhere('jobApplication.middleName ILIKE :search', { search })
            .orWhere('jobApplication.lastName ILIKE :search', { search })
            .orWhere(
              `CONCAT_WS(' ', jobApplication.firstName, jobApplication.middleName, jobApplication.lastName) ILIKE :search`,
              { search },
            );
        }),
      );
    }

    if (dto.jobId) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: dto.jobId,
      });
    }

    if (dto.contactId) {
      queryBuilder.andWhere('jobApplication.contactId = :contactId', {
        contactId: dto.contactId,
      });
    }

    if (dto.status) {
      queryBuilder.andWhere('jobApplication.status = :status', {
        status: dto.status,
      });
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder
      .setFindOptions({
        relations: {
          job: true,
        },
      })
      .getManyAndCount();
  }

  async create(
    input: CreateJobApplicationInput,
  ): Promise<JobApplicationEntity> {
    const jobApplication = this.repository.create(input);
    return this.repository.save(jobApplication);
  }

  async createPublic(
    createDto: CreateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity> {
    // Saved first - attachments need the generated jobApplicationId.
    const jobApplication = await this.repository.save(
      this.repository.create(createDto),
    );

    await this.attachFiles(jobApplication, resume, coverLetter);

    return this.repository.save(jobApplication);
  }

  async updatePublic(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity | undefined> {
    const jobApplication = await this.repository.preload({
      jobApplicationId,
      ...dto,
    });

    if (!jobApplication) {
      return undefined;
    }

    await this.attachFiles(jobApplication, resume, coverLetter);

    return this.repository.save(jobApplication);
  }

  // Uploads resume/cover letter only when the application doesn't already
  // have one, and links the created attachments onto the entity (unsaved).
  private async attachFiles(
    jobApplication: JobApplicationEntity,
    resume?: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ) {
    if (!jobApplication.resumeId && resume) {
      jobApplication.resumeId = await this.uploadAttachment(
        jobApplication.jobApplicationId,
        resume,
        RESUME_STORAGE_FOLDER,
      );
    }

    if (!jobApplication.coverLetterId && coverLetter) {
      jobApplication.coverLetterId = await this.uploadAttachment(
        jobApplication.jobApplicationId,
        coverLetter,
        COVER_LETTER_STORAGE_FOLDER,
      );
    }
  }

  private async uploadAttachment(
    jobApplicationId: string,
    file: Express.Multer.File,
    folder: string,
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

  async findById(jobApplicationId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { jobApplicationId },
      relations: {
        job: true,
      },
      withDeleted,
    });
  }

  async updateStatus(
    jobApplicationId: string,
    dto: JobApplicationStatusUpdate,
  ) {
    return this.repository.update({ jobApplicationId }, dto);
  }

  async updateCandidateFields(
    jobApplicationId: string,
    fields: UpdateCandidateFieldsInput,
  ) {
    return this.repository.update({ jobApplicationId }, fields);
  }
}
