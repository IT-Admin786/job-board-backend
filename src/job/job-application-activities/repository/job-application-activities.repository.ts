import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { FindJobApplicationActivityDto } from '@/job/job-application-activities/dto';
import { JobApplicationActivityEntity } from '@/job/job-application-activities/entity';
import {
  CANDIDATE_TIMELINE_ACTIVITY_TYPES,
  JobApplicationActivityTypeEnum,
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
  // Activities saved in one transaction share created_at (a first review
  // that also changes the status), so ties are ordered by the step they are
  // in the application's life: applied, then reviewed, then status changes.
  async findCandidateTimeline(jobApplicationId: string) {
    return this.repository
      .createQueryBuilder('activity')
      .select([
        'activity.jobApplicationActivityId',
        'activity.activityType',
        'activity.status',
        'activity.createdAt',
      ])
      .where('activity.jobApplicationId = :jobApplicationId', {
        jobApplicationId,
      })
      .andWhere('activity.activityType IN (:...activityTypes)', {
        activityTypes: CANDIDATE_TIMELINE_ACTIVITY_TYPES,
      })
      .orderBy('activity.createdAt', 'ASC')
      .addOrderBy(
        `CASE activity.activityType WHEN :appliedType THEN 0 WHEN :reviewedType THEN 1 ELSE 2 END`,
        'ASC',
      )
      .addOrderBy('activity.jobApplicationActivityId', 'ASC')
      .setParameters({
        appliedType: JobApplicationActivityTypeEnum.APPLIED,
        reviewedType: JobApplicationActivityTypeEnum.REVIEWED,
      })
      .getMany();
  }
}
