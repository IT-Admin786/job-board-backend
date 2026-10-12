import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, Repository } from 'typeorm';

import { JobApplicationAddressEntity } from '@/job/job-application-addresses/entity';
import {
  CreateJobApplicationDto,
  FindJobApplicationDto,
  UpdateJobApplicationDto,
} from '@/job/job-application/dto';
import { JobApplicationEntity } from '@/job/job-application/entity';
import {
  AttachFilesFunction,
  CreateJobApplicationInput,
  FindOneJobApplication,
  JobApplicationConflictInput,
  JobApplicationStatusUpdate,
  UpdateCandidateFieldsInput,
} from '@/job/job-application/types';
import { JobApplicationStatusEnum } from '@/job/types';
import { createLocation, paginate } from '@/shared/utils';

@Injectable()
export class JobApplicationRepository {
  constructor(
    @InjectRepository(JobApplicationEntity, 'postgres')
    private readonly repository: Repository<JobApplicationEntity>,
  ) {}

  async countApplicants(jobId: string) {
    return this.repository.count({
      where: {
        jobId,
        status: Not(JobApplicationStatusEnum.DRAFT),
      },
    });
  }

  async findOne(input: FindOneJobApplication) {
    const queryBuilder = this.repository.createQueryBuilder('jobApplication');

    if (input.ignoreId) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    if (input.jobApplicationId) {
      queryBuilder.andWhere(
        'jobApplication.jobApplicationId = :jobApplicationId',
        { jobApplicationId: input.jobApplicationId },
      );
    }

    if (input.jobId) {
      queryBuilder.andWhere('jobApplication.jobId = :jobId', {
        jobId: input.jobId,
      });
    }

    if (input.email) {
      queryBuilder.andWhere('jobApplication.email = :email', {
        email: input.email,
      });
    }

    if (input.primaryMobile) {
      queryBuilder.andWhere('jobApplication.primaryMobile = :primaryMobile', {
        primaryMobile: input.primaryMobile,
      });
    }

    return queryBuilder.getOne();
  }

  async findConflicting(input: JobApplicationConflictInput) {
    if (!input.email && !input.primaryMobile) {
      return null;
    }

    const queryBuilder = this.repository
      .createQueryBuilder('jobApplication')
      .where('jobApplication.jobId = :jobId', { jobId: input.jobId });

    if (input.ignoreId) {
      queryBuilder.andWhere('jobApplication.jobApplicationId != :ignoreId', {
        ignoreId: input.ignoreId,
      });
    }

    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (input.email) {
          qb.orWhere('jobApplication.email = :email', { email: input.email });
        }

        if (input.primaryMobile) {
          qb.orWhere('jobApplication.primaryMobile = :primaryMobile', {
            primaryMobile: input.primaryMobile,
          });
        }
      }),
    );

    return queryBuilder.getOne();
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
    attachFiles: AttachFilesFunction,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity> {
    // Saved first - attachments need the generated jobApplicationId.
    const jobApplication = await this.repository.save(
      this.repository.create(createDto),
    );

    await attachFiles(jobApplication, resume, coverLetter);

    return this.repository.save(jobApplication);
  }

  async updatePublic(
    jobApplicationId: string,
    dto: UpdateJobApplicationDto,
    attachFiles: AttachFilesFunction,
    resume: Express.Multer.File,
    coverLetter?: Express.Multer.File,
  ): Promise<JobApplicationEntity | undefined> {
    const { address, ...restOfDto } = dto;

    const foundJobApplication = await this.repository.findOne({
      where: {
        jobApplicationId,
      },
      relations: {
        address: true,
      },
    });

    if (!foundJobApplication) {
      return undefined;
    }

    const jobApplication = this.repository.merge(
      foundJobApplication,
      restOfDto,
    );

    const addressRepository = this.repository.manager.getRepository(
      JobApplicationAddressEntity,
    );
    if (address) {
      if (jobApplication.address) {
        const { latitude, longitude, ...restOfAddress } = address;

        const location = createLocation(latitude, longitude);

        await addressRepository.update(
          { jobApplicationId },
          {
            ...restOfAddress,
            location,
          },
        );
      } else {
        await addressRepository.insert({
          ...address,
          jobApplicationId,
        });
      }
    }

    await attachFiles(jobApplication, resume, coverLetter);

    return await this.repository.save(jobApplication, { reload: true });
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
