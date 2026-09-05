import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindJobPublicDto } from '@/job/jobs/dto';
import { JobsService } from '@/job/jobs/service';

@Controller('jobs')
@ApiTags('Jobs Public')
export class JobsPublicController {
  constructor(public readonly jobService: JobsService) {}

  @Get()
  async findAll(@Query() dto: FindJobPublicDto) {
    console.log('dto values: ', dto);

    return await this.jobService.findAllPublic(dto);
  }
}
