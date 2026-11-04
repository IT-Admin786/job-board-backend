import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ContactEntity } from '@/auth/contacts/entity';
import { JobApplicationActivitiesService } from '@/job/job-application-activities/service';
import { JobApplicationActivityTypeEnum } from '@/job/job-application-activities/types';
import {
  CreateJobApplicationNoteDto,
  FindJobApplicationNoteDto,
  UpdateJobApplicationNoteDto,
} from '@/job/job-application-notes/dto';
import { JobApplicationNoteRepository } from '@/job/job-application-notes/repository';
import { JobApplicationsService } from '@/job/job-application/service';

// Every method first checks the job application belongs to the employer's
// school (404 otherwise, see findEmployerApplicationOrFail). Any employer of
// the school can read and add notes; only the author can edit or delete one.
@Injectable()
export class JobApplicationNotesService {
  constructor(
    private readonly jobApplicationNoteRepository: JobApplicationNoteRepository,
    private readonly jobApplicationsService: JobApplicationsService,
    private readonly jobApplicationActivitiesService: JobApplicationActivitiesService,
  ) {}

  async create(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: CreateJobApplicationNoteDto,
  ) {
    await this.jobApplicationsService.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    const { jobApplicationNoteId } =
      await this.jobApplicationNoteRepository.create({
        jobApplicationId,
        note: dto.note,
        createdBy: employer.contactId,
      });

    await this.jobApplicationActivitiesService.record({
      jobApplicationId,
      activityType: JobApplicationActivityTypeEnum.NOTE_ADDED,
      description: 'Note added',
      performedBy: employer.contactId,
      metadata: { jobApplicationNoteId },
    });

    return this.findOneOrFail(jobApplicationId, jobApplicationNoteId);
  }

  async findAll(
    employer: ContactEntity,
    jobApplicationId: string,
    dto: FindJobApplicationNoteDto,
  ) {
    await this.jobApplicationsService.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    const [data, total] = await this.jobApplicationNoteRepository.findAll(
      jobApplicationId,
      dto,
    );

    return { data, total };
  }

  async update(
    employer: ContactEntity,
    jobApplicationId: string,
    jobApplicationNoteId: string,
    dto: UpdateJobApplicationNoteDto,
  ) {
    const jobApplicationNote = await this.findOwnNoteOrFail(
      employer,
      jobApplicationId,
      jobApplicationNoteId,
    );

    await this.jobApplicationNoteRepository.update(jobApplicationNote, {
      note: dto.note,
      updatedBy: employer.contactId,
    });

    await this.jobApplicationActivitiesService.record({
      jobApplicationId,
      activityType: JobApplicationActivityTypeEnum.NOTE_UPDATED,
      description: 'Note updated',
      performedBy: employer.contactId,
      metadata: { jobApplicationNoteId },
    });

    return this.findOneOrFail(jobApplicationId, jobApplicationNoteId);
  }

  async remove(
    employer: ContactEntity,
    jobApplicationId: string,
    jobApplicationNoteId: string,
  ) {
    await this.findOwnNoteOrFail(
      employer,
      jobApplicationId,
      jobApplicationNoteId,
    );

    await this.jobApplicationNoteRepository.delete(jobApplicationNoteId);

    await this.jobApplicationActivitiesService.record({
      jobApplicationId,
      activityType: JobApplicationActivityTypeEnum.NOTE_DELETED,
      description: 'Note deleted',
      performedBy: employer.contactId,
      metadata: { jobApplicationNoteId },
    });
  }

  private async findOwnNoteOrFail(
    employer: ContactEntity,
    jobApplicationId: string,
    jobApplicationNoteId: string,
  ) {
    await this.jobApplicationsService.findEmployerApplicationOrFail(
      employer,
      jobApplicationId,
    );

    const jobApplicationNote = await this.findOneOrFail(
      jobApplicationId,
      jobApplicationNoteId,
    );

    if (jobApplicationNote.createdBy !== employer.contactId) {
      throw new ForbiddenException(
        'Only the author can edit or delete this note',
      );
    }

    return jobApplicationNote;
  }

  private async findOneOrFail(
    jobApplicationId: string,
    jobApplicationNoteId: string,
  ) {
    const jobApplicationNote = await this.jobApplicationNoteRepository.findById(
      jobApplicationId,
      jobApplicationNoteId,
    );

    if (!jobApplicationNote) {
      throw new NotFoundException('Job-application note not found');
    }

    return jobApplicationNote;
  }
}
