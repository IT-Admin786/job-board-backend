import { Body, Controller, Get, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  CandidateProfileResponseDto,
  UpdateCandidateProfileDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { IMAGE_MIME_TYPES } from '@/shared/constants';
import {
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
  IsEmployerSession,
} from '@/shared/modules/authentication/decorator';

// Full profile of the logged-in contact, candidate or employer: read in one
// call and updated through one endpoint.
@Controller('candidate/profile')
@ApiTags('Candidate Profile Public')
@ContactAuth()
export class CandidateProfileCandidateController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get my full profile with every section and its completion',
  })
  @ApiSuccessResponse(
    CandidateProfileResponseDto,
    'Candidate profile fetched successfully',
  )
  async findMine(
    @CurrentContact() contact: ContactEntity,
  ): Promise<ApiResponseDto<CandidateProfileResponseDto>> {
    const data = await this.contactsService.findCandidateProfile(
      contact.contactId,
    );

    return {
      success: true,
      message: 'Candidate profile fetched successfully',
      data,
    };
  }

  @Put()
  @ApiOperation({
    summary: 'Update my profile and profile image',
    description:
      'For candidates and employers. multipart/form-data. Only the fields sent are changed. profileImage (JPG or PNG) replaces the current image. Email and mobile cannot be changed here; sending either is refused with a 400. To change the email use /contact-info/send-otp and /contact-info/verify-otp. Employers must send contactId, the id of the profile being edited. The profile image of an employer is public: it is shown as the manager image on the jobs they manage, already published ones included.',
  })
  @ApiSuccessResponse(
    CandidateProfileResponseDto,
    'Candidate profile updated successfully',
  )
  @ApiBadRequestResponse({ description: 'Invalid field or image file' })
  @ApiForbiddenResponse({
    description:
      'The contact is not a candidate or an employer, or is an employer signed in with a candidate session',
  })
  @ApiConflictResponse({
    description:
      'The LinkedIn URL belongs to another contact, or contactId is not the signed-in contact',
  })
  @UploadFile('profileImage', { bodyDto: UpdateCandidateProfileDto })
  async update(
    @CurrentContact() contact: ContactEntity,
    @IsEmployerSession() isEmployerSession: boolean,
    @Body() dto: UpdateCandidateProfileDto,
    @UploadedFile({
      mimeTypes: IMAGE_MIME_TYPES,
      fieldName: 'profileImage',
      matchExtension: true,
      fileIsRequired: false,
    })
    profileImage?: Express.Multer.File,
  ): Promise<ApiResponseDto<CandidateProfileResponseDto>> {
    const data = await this.contactsService.updateCandidateProfile(
      contact.contactId,
      dto,
      profileImage,
      isEmployerSession,
    );

    return {
      success: true,
      message: 'Candidate profile updated successfully',
      data,
    };
  }
}
