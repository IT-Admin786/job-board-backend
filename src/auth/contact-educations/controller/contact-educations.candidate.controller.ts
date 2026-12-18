import { Body, Controller, Post, Put } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactEducationResponseDto,
  CreateCandidateEducationDto,
  UpdateContactEducationDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import { ContactEntity } from '@/auth/contacts/entity';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';

// Educations of the logged-in candidate. Every route only sees the
// candidate's own educations.
@Controller('candidate/profile/education')
@ApiTags('Candidate Profile Public')
@ContactAuth()
export class ContactEducationsCandidateController {
  constructor(
    private readonly contactEducationsService: ContactEducationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add an education to my profile' })
  @ApiCreatedSuccessResponse(
    ContactEducationResponseDto,
    'Education created successfully',
  )
  @ApiNotFoundResponse({ description: 'School type not found' })
  @ApiConflictResponse({
    description: 'Only one education can be marked as currently pursuing',
  })
  async create(
    @CurrentContact() contact: ContactEntity,
    @Body() dto: CreateCandidateEducationDto,
  ): Promise<ApiResponseDto<ContactEducationResponseDto>> {
    const education = await this.contactEducationsService.createForContact(
      contact.contactId,
      dto,
    );

    return {
      success: true,
      message: 'Education created successfully',
      data: education,
    };
  }

  @Put(':educationId')
  @ApiOperation({
    summary: 'Update one of my educations',
    description: 'Only the fields sent are changed.',
  })
  @ApiSuccessResponse(
    ContactEducationResponseDto,
    'Education updated successfully',
  )
  @ApiNotFoundResponse({
    description:
      'Education not found for this candidate, or school type not found',
  })
  @ApiConflictResponse({
    description: 'Only one education can be marked as currently pursuing',
  })
  async update(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('educationId') educationId: string,
    @Body() dto: UpdateContactEducationDto,
  ): Promise<ApiResponseDto<ContactEducationResponseDto>> {
    const education = await this.contactEducationsService.updateForContact(
      contact.contactId,
      educationId,
      dto,
    );

    return {
      success: true,
      message: 'Education updated successfully',
      data: education,
    };
  }
}
