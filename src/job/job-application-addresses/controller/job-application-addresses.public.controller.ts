import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Applicant addresses are submitted through the job-application endpoints,
// so no public address endpoints are exposed here.
@Controller('job-application-addresses')
@ApiTags('Job Application Addresses Public')
export class JobApplicationAddressesPublicController {}
