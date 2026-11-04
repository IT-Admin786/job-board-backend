import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobApplicationNoteDto } from '@/job/job-application-notes/dto';
import { JobApplicationNoteEntity } from '@/job/job-application-notes/entity';
import {
  CreateJobApplicationNoteInput,
  UpdateJobApplicationNoteInput,
} from '@/job/job-application-notes/types';
import { SortOrderEnum } from '@/job/job-application/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationNoteRepository {
  constructor(
    @InjectRepository(JobApplicationNoteEntity, 'postgres')
    private readonly repository: Repository<JobApplicationNoteEntity>,
  ) {}

  async findAll(jobApplicationId: string, dto: FindJobApplicationNoteDto) {
    const queryBuilder = this.createSelectQuery().where(
      'note.jobApplicationId = :jobApplicationId',
      { jobApplicationId },
    );

    if (dto.search) {
      queryBuilder.andWhere('note.note ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    queryBuilder
      .orderBy('note.createdAt', dto.sortOrder ?? SortOrderEnum.DESC)
      .addOrderBy('note.jobApplicationNoteId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findById(jobApplicationId: string, jobApplicationNoteId: string) {
    return this.createSelectQuery()
      .where('note.jobApplicationNoteId = :jobApplicationNoteId', {
        jobApplicationNoteId,
      })
      .andWhere('note.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .getOne();
  }

  async create(input: CreateJobApplicationNoteInput) {
    return this.repository.save(this.repository.create(input));
  }

  async update(
    jobApplicationNote: JobApplicationNoteEntity,
    input: UpdateJobApplicationNoteInput,
  ) {
    this.repository.merge(jobApplicationNote, input);
    return this.repository.save(jobApplicationNote);
  }

  async delete(jobApplicationNoteId: string) {
    return this.repository.softDelete({ jobApplicationNoteId });
  }

  // ====== Helper functions ======

  // createdAt/updatedAt are select: false on BaseEntity but are part of the
  // response; only the names of the creator/updater are exposed.
  private createSelectQuery() {
    return this.repository
      .createQueryBuilder('note')
      .addSelect(['note.createdAt', 'note.updatedAt'])
      .innerJoin('note.creator', 'creator')
      .addSelect(['creator.contactId', 'creator.firstName', 'creator.lastName'])
      .leftJoin('note.updater', 'updater')
      .addSelect([
        'updater.contactId',
        'updater.firstName',
        'updater.lastName',
      ]);
  }
}
