import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('screening-question-categories')
@ApiTags('Screening Question Categories Public')
@EmployerAuth()
export class ScreeningQuestionCategoriesPublicController {}
