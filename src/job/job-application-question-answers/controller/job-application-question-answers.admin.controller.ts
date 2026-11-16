import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/job-application-question-answers')
@ApiTags('Job Application Question Answers Admin')
@StaffAuth()
export class JobApplicationQuestionAnswersAdminController {}
