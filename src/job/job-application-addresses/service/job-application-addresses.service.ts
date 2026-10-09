import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateJobApplicationAddressDto,
  FindJobApplicationAddressDto,
  UpdateJobApplicationAddressDto,
} from '@/job/job-application-addresses/dto';
import { JobApplicationAddressRepository } from '@/job/job-application-addresses/repository';
import { JobApplicationsService } from '@/job/job-application/service';
import { createLocation, handleForeignKeyNotFound } from '@/shared/utils';

@Injectable()
export class JobApplicationAddressesService {
  constructor(
    private readonly jobApplicationAddressRepository: JobApplicationAddressRepository,
    private readonly jobApplicationsService: JobApplicationsService,
  ) {}

  async findAll(dto: FindJobApplicationAddressDto) {
    const [addresses, total] =
      await this.jobApplicationAddressRepository.findAll(dto);

    return { data: addresses, total };
  }

  async findById(jobApplicationAddressId: string) {
    const address = await this.jobApplicationAddressRepository.findById(
      jobApplicationAddressId,
    );

    if (!address) {
      throw new NotFoundException('Job-application address not found');
    }

    return address;
  }

  async create(dto: CreateJobApplicationAddressDto) {
    await this.validateJobApplication(dto.jobApplicationId);

    const { latitude, longitude, ...address } = dto;

    return this.jobApplicationAddressRepository.create({
      ...address,
      location: createLocation(latitude, longitude),
    });
  }

  async update(
    jobApplicationAddressId: string,
    dto: UpdateJobApplicationAddressDto,
  ) {
    const address = await this.findById(jobApplicationAddressId);

    if (
      dto.jobApplicationId !== undefined &&
      dto.jobApplicationId !== address.jobApplicationId
    ) {
      await this.validateJobApplication(
        dto.jobApplicationId,
        jobApplicationAddressId,
      );
    }

    const { latitude, longitude, ...rest } = dto;
    const location = createLocation(latitude, longitude);

    return this.jobApplicationAddressRepository.update(address, {
      ...rest,
      // Keep the existing location unless new coordinates are provided
      ...(location && { location }),
    });
  }

  async delete(jobApplicationAddressId: string) {
    await this.findById(jobApplicationAddressId);

    return this.jobApplicationAddressRepository.delete(jobApplicationAddressId);
  }

  async restore(jobApplicationAddressId: string) {
    const address = await this.jobApplicationAddressRepository.findById(
      jobApplicationAddressId,
      true,
    );

    if (!address) {
      throw new NotFoundException('Job-application address not found');
    }

    // A job application can only have one active address
    await this.checkExistingAddress(
      address.jobApplicationId,
      jobApplicationAddressId,
    );

    return this.jobApplicationAddressRepository.restore(
      jobApplicationAddressId,
    );
  }

  // ====== Helper functions ======

  private async validateJobApplication(
    jobApplicationId: string,
    ignoreId?: string,
  ) {
    await handleForeignKeyNotFound(
      async () => await this.jobApplicationsService.findById(jobApplicationId),
      'Job-application not found',
    );

    await this.checkExistingAddress(jobApplicationId, ignoreId);
  }

  private async checkExistingAddress(
    jobApplicationId: string,
    ignoreId?: string,
  ) {
    const exists =
      await this.jobApplicationAddressRepository.existsByJobApplicationId(
        jobApplicationId,
        ignoreId,
      );

    if (exists) {
      throw new ConflictException(
        'Address already exists for this job-application',
      );
    }
  }
}
