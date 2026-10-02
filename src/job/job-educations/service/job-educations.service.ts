import { Injectable } from '@nestjs/common';

import {
  CreateJobEducationDto,
  UpdateJobEducationDto,
} from '@/job/job-educations/dto';

@Injectable()
export class JobEducationsService {
  create(_createJobEducationDto: CreateJobEducationDto) {
    return 'This action adds a new jobEducation';
  }

  findAll() {
    return `This action returns all jobEducations`;
  }

  findOne(id: string) {
    return `This action returns a #${id} jobEducation`;
  }

  update(id: string, _updateJobEducationDto: UpdateJobEducationDto) {
    return `This action updates a #${id} jobEducation`;
  }

  remove(id: string) {
    return `This action removes a #${id} jobEducation`;
  }
}
