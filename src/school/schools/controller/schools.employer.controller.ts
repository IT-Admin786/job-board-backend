import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  FindSchoolDto,
  ProfileCompletionResponseDto,
  SchoolResponseDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import { ProfileCompletion } from '@/school/schools/types';
import { ApiPaginationResponse, ApiSuccessResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer/schools')
@ApiTags('Schools Employer Dashboard')
@EmployerAuth()
export class SchoolsEmployerController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Get()
  @ApiOperation({
    summary:
      'Search schools, for an employer without a school to pick one for a job',
  })
  @ApiPaginationResponse(SchoolResponseDto, 'Schools fetched successfully')
  async findAll(
    @Query() dto: FindSchoolDto,
  ): Promise<ApiPaginationResponseDto<SchoolEntity>> {
    const { data, total } = await this.schoolsService.findAll(dto);

    return {
      success: true,
      message: 'Schools fetched successfully',
      data,
      total,
    };
  }

  @Get('me')
  @ApiOperation({
    summary:
      "Get the logged in employer's school with its address. null when the employer has no school",
  })
  @ApiSuccessResponse(SchoolResponseDto, 'School fetched successfully')
  async findEmployerSchool(
    @CurrentContact() currentEmployer: ContactEntity,
  ): Promise<ApiResponseDto<SchoolEntity | null>> {
    const school =
      await this.schoolsService.findEmployerSchool(currentEmployer);

    return {
      success: true,
      message: 'School fetched successfully',
      data: school,
    };
  }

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
