import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreateEmployerSchoolDto,
  FindSchoolDto,
  ProfileCompletionResponseDto,
  SchoolResponseDto,
} from '@/school/schools/dto';
import { SchoolEntity } from '@/school/schools/entity';
import { SchoolsService } from '@/school/schools/service';
import { ProfileCompletion } from '@/school/schools/types';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
} from '@/shared/decorators';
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
      'Search verified schools, for an employer without a school to pick one for a job',
  })
  @ApiPaginationResponse(SchoolResponseDto, 'Schools fetched successfully')
  async findAll(
    @Query() dto: FindSchoolDto,
    @CurrentContact() contact: ContactEntity,
  ): Promise<ApiPaginationResponseDto<SchoolEntity>> {
    const { data, total } = await this.schoolsService.findAllForEmployers(
      dto,
      contact.contactId,
    );

    return {
      success: true,
      message: 'Schools fetched successfully',
      data,
      total,
    };
  }

  @Post()
  @ApiOperation({
    summary:
      "Add a school that isn't listed yet, for a job. It stays unverified until staff review it",
  })
  @ApiCreatedSuccessResponse(SchoolResponseDto, 'School added successfully')
  async create(
    @Body() dto: CreateEmployerSchoolDto,
    @CurrentContact() employer: ContactEntity,
  ): Promise<ApiResponseDto<SchoolEntity>> {
    const school = await this.schoolsService.createForEmployer(dto, employer);

    return {
      success: true,
      message: 'School added successfully',
      data: school,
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
