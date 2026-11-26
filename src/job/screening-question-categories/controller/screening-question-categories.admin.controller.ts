import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/screening-question-categories')
@ApiTags('Screening Question Categories Admin')
@StaffAuth()
export class ScreeningQuestionCategoriesAdminController {}
