import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('job-application-question-answers')
@ApiTags('Job Application Question Answers Public')
@EmployerAuth()
export class JobApplicationQuestionAnswersPublicController {}
