import { Body, Controller, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactEmploymentHistoryResponseDto,
  CreateCandidateEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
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

// Experiences (employment histories) of the logged-in candidate. Every route
// only sees the candidate's own experiences.
@Controller('candidate/profile/experience')
@ApiTags('Candidate Profile Public')
@ContactAuth()
export class ContactEmploymentHistoriesCandidateController {
  constructor(
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add an experience to my profile' })
  @ApiCreatedSuccessResponse(
    ContactEmploymentHistoryResponseDto,
    'Experience created successfully',
  )
  @ApiNotFoundResponse({ description: 'School not found' })
  @ApiBadRequestResponse({
    description: 'Missing school or to date before from date',
  })
  async create(
    @CurrentContact() contact: ContactEntity,
    @Body() dto: CreateCandidateEmploymentHistoryDto,
  ): Promise<ApiResponseDto<ContactEmploymentHistoryResponseDto>> {
    const experience =
      await this.contactEmploymentHistoriesService.createForContact(
        contact.contactId,
        dto,
      );

    return {
      success: true,
      message: 'Experience created successfully',
      data: experience,
    };
  }

  @Put(':experienceId')
  @ApiOperation({
    summary: 'Update one of my experiences',
    description: 'Only the fields sent are changed.',
  })
  @ApiSuccessResponse(
    ContactEmploymentHistoryResponseDto,
    'Experience updated successfully',
  )
  @ApiNotFoundResponse({
    description: 'Experience not found for this candidate, or school not found',
  })
  @ApiBadRequestResponse({ description: 'To date is before from date' })
  async update(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('experienceId') experienceId: string,
    @Body() dto: UpdateContactEmploymentHistoryDto,
  ): Promise<ApiResponseDto<ContactEmploymentHistoryResponseDto>> {
    const experience =
      await this.contactEmploymentHistoriesService.updateForContact(
        contact.contactId,
        experienceId,
        dto,
      );

    return {
      success: true,
      message: 'Experience updated successfully',
      data: experience,
    };
  }
}
