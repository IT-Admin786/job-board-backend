import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiForbiddenResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CandidateProfileResponseDto,
  UpdateCandidateProfileDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';

// The logged-in candidate's own profile. The contact always comes from the
// access token, never from the request, so a candidate can only read and
// change their own profile.
@Controller('candidate/profile')
@ApiTags('Candidate Profile')
@ContactAuth()
@ApiForbiddenResponse({ description: 'The contact is not a candidate' })
export class ContactsCandidateController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  @ApiOperation({
    summary: "Find the logged-in candidate's profile",
    description:
      'Personal and contact details with the addresses, education, work experience, certifications, languages and documents (resumes, cover letters).',
  })
  @ApiSuccessResponse(
    CandidateProfileResponseDto,
    'Candidate profile fetched successfully',
  )
  async findProfile(
    @CurrentContact() candidate: ContactEntity,
  ): Promise<ApiResponseDto<CandidateProfileResponseDto>> {
    const profile = await this.contactsService.findCandidateProfile(
      candidate.contactId,
    );

    return {
      success: true,
      message: 'Candidate profile fetched successfully',
      data: profile,
    };
  }

  @Put()
  @ApiOperation({
    summary: "Update the logged-in candidate's profile",
    description:
      'Fields left out keep their value. The email cannot be changed.',
  })
  @ApiSuccessResponse(
    CandidateProfileResponseDto,
    'Candidate profile updated successfully',
  )
  async updateProfile(
    @CurrentContact() candidate: ContactEntity,
    @Body() dto: UpdateCandidateProfileDto,
  ): Promise<ApiResponseDto<CandidateProfileResponseDto>> {
    const profile = await this.contactsService.updateCandidateProfile(
      candidate.contactId,
      dto,
    );

    return {
      success: true,
      message: 'Candidate profile updated successfully',
      data: profile,
    };
  }
}
