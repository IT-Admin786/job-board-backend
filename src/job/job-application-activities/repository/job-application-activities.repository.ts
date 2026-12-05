import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import {
  CANDIDATE_TIMELINE_ACTIVITY_TYPES,
  RecordJobApplicationActivityInput,
} from '@/job/job-application-activities/types';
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
      .leftJoinAndSelect('activity.performer', 'performer')
      .where('activity.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .orderBy('activity.createdAt', dto.sortOrder ?? SortOrderEnum.DESC)
      // Tie-breaker so pages are stable for activities in the same instant.
      .addOrderBy('activity.jobApplicationActivityId', 'ASC');

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  // Oldest first. Only the steps a candidate sees (never notes) and only the
  // columns the timeline shows.
  async findCandidateTimeline(jobApplicationId: string) {
    return this.repository.find({
      select: {
        jobApplicationActivityId: true,
        activityType: true,
        status: true,
        createdAt: true,
      },
      where: {
        jobApplicationId,
        activityType: In(CANDIDATE_TIMELINE_ACTIVITY_TYPES),
      },
      order: { createdAt: 'ASC', jobApplicationActivityId: 'ASC' },
    });
  }
}
