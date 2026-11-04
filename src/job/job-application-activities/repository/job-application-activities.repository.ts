import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import { RecordJobApplicationActivityInput } from '@/job/job-application-activities/types';
import { SortOrderEnum } from '@/job/job-application/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationActivityRepository {
  constructor(
    @InjectRepository(JobApplicationActivityEntity, 'postgres')
    private readonly repository: Repository<JobApplicationActivityEntity>,
  ) {}

  async create(input: RecordJobApplicationActivityInput) {
    return this.repository.save(this.repository.create(input));
  }

  async findAllByJobApplicationId(
    jobApplicationId: string,
    dto: FindJobApplicationActivityDto,
  ) {
    const queryBuilder = this.repository
      .createQueryBuilder('activity')
      .addSelect('activity.createdAt')
      .leftJoin('activity.performer', 'performer')
      .addSelect([
        'performer.contactId',
        'performer.firstName',
        'performer.lastName',
      ])
      .where('activity.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .orderBy('activity.createdAt', dto.sortOrder ?? SortOrderEnum.DESC)
      // Tie-breaker so pages are stable for activities in the same instant.
      .addOrderBy('activity.jobApplicationActivityId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }
}
