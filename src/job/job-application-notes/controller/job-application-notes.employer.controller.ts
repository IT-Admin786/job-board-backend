import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ContactEntity } from '@/auth/contacts/entity';
import {
  CreateJobApplicationNoteDto,
  FindJobApplicationNoteDto,
  JobApplicationNoteResponseDto,
  UpdateJobApplicationNoteDto,
} from '@/job/job-application-notes/dto';
import { JobApplicationNoteEntity } from '@/job/job-application-notes/entity';
import { JobApplicationNotesService } from '@/job/job-application-notes/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer/jobs/applicants/:jobApplicationId/notes')
@ApiTags('Job Application Notes Employer Dashboard')
@EmployerAuth()
export class JobApplicationNotesEmployerController {
  constructor(
    private readonly jobApplicationNotesService: JobApplicationNotesService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add a team note to an applicant' })
  @ApiCreatedSuccessResponse(
    JobApplicationNoteResponseDto,
    'Job-application note created successfully',
  )
  async create(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Body() dto: CreateJobApplicationNoteDto,
  ): Promise<ApiResponseDto<JobApplicationNoteEntity>> {
    const data = await this.jobApplicationNotesService.create(
      currentEmployer,
      jobApplicationId,
      dto,
    );

    return {
      success: true,
      message: 'Job-application note created successfully',
      data,
    };
  }

  @Get()
  @ApiOperation({ summary: "List an applicant's team notes" })
  @ApiPaginationResponse(
    JobApplicationNoteResponseDto,
    'Job-application notes fetched successfully',
  )
  async findAll(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @Query() dto: FindJobApplicationNoteDto,
  ): Promise<ApiPaginationResponseDto<JobApplicationNoteEntity>> {
    const { data, total } = await this.jobApplicationNotesService.findAll(
      currentEmployer,
      jobApplicationId,
      dto,
    );

    return {
      success: true,
      message: 'Job-application notes fetched successfully',
      data,
      total,
    };
  }

  @Put(':jobApplicationNoteId')
  @ApiOperation({ summary: 'Update a team note (author only)' })
  @ApiSuccessResponse(
    JobApplicationNoteResponseDto,
    'Job-application note updated successfully',
  )
  async update(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @UuidParam('jobApplicationNoteId') jobApplicationNoteId: string,
    @Body() dto: UpdateJobApplicationNoteDto,
  ): Promise<ApiResponseDto<JobApplicationNoteEntity>> {
    const data = await this.jobApplicationNotesService.update(
      currentEmployer,
      jobApplicationId,
      jobApplicationNoteId,
      dto,
    );

    return {
      success: true,
      message: 'Job-application note updated successfully',
      data,
    };
  }

  @Delete(':jobApplicationNoteId')
  @ApiOperation({ summary: 'Delete a team note (author only)' })
  @ApiSuccessResponseNoData('Job-application note deleted successfully')
  async remove(
    @CurrentContact() currentEmployer: ContactEntity,
    @UuidParam('jobApplicationId') jobApplicationId: string,
    @UuidParam('jobApplicationNoteId') jobApplicationNoteId: string,
  ): Promise<ApiResponseDto> {
    await this.jobApplicationNotesService.remove(
      currentEmployer,
      jobApplicationId,
      jobApplicationNoteId,
    );

    return {
      success: true,
      message: 'Job-application note deleted successfully',
    };
  }
}
