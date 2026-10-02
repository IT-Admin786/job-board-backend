import { PartialType } from '@nestjs/swagger';

import { CreateJobEducationDto } from './create-job-education.dto';

export class UpdateJobEducationDto extends PartialType(CreateJobEducationDto) {}
