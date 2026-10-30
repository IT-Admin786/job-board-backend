import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import { ProfileCompletionResponseDto } from '@/school/schools/dto';
import { SchoolsService } from '@/school/schools/service';
import { ProfileCompletion } from '@/school/schools/types';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer/schools')
@ApiTags('Schools Employer Dashboard')
@EmployerAuth()
export class SchoolsEmployerController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get('profile-completion')
  @ApiOperation({
    summary: "Get profile completion of the logged in employer's school",
  })
  @ApiSuccessResponse(
    ProfileCompletionResponseDto,
    'Profile completion fetched successfully',
  )
  async getProfileCompletion(
    @CurrentContact() currentEmployer: ContactEntity,
  ): Promise<ApiResponseDto<ProfileCompletion>> {
    const completion =
      await this.schoolsService.getProfileCompletion(currentEmployer);

    return {
      success: true,
      message: 'Profile completion fetched successfully',
      data: completion,
    };
  }
}
