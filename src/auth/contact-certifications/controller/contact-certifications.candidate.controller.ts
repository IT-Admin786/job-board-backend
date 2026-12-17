import { Body, Controller, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactCertificationResponseDto,
  CreateCandidateCertificationDto,
  UpdateContactCertificationDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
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

// Certifications of the logged-in candidate. Every route only sees the
// candidate's own certifications.
@Controller('candidate/profile/certifications')
@ApiTags('Candidate Profile Public')
@ContactAuth()
export class ContactCertificationsCandidateController {
  constructor(
    private readonly contactCertificationsService: ContactCertificationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add a certification to my profile' })
  @ApiCreatedSuccessResponse(
    ContactCertificationResponseDto,
    'Certification created successfully',
  )
  @ApiNotFoundResponse({ description: 'Certification area not found' })
  @ApiBadRequestResponse({
    description:
      'Certification area missing, or expiration date before issue date',
  })
  async create(
    @CurrentContact() contact: ContactEntity,
    @Body() dto: CreateCandidateCertificationDto,
  ): Promise<ApiResponseDto<ContactCertificationResponseDto>> {
    const certification =
      await this.contactCertificationsService.createForContact(
        contact.contactId,
        dto,
      );

    return {
      success: true,
      message: 'Certification created successfully',
      data: certification,
    };
  }

  @Put(':certificationId')
  @ApiOperation({
    summary: 'Update one of my certifications',
    description: 'Only the fields sent are changed.',
  })
  @ApiSuccessResponse(
    ContactCertificationResponseDto,
    'Certification updated successfully',
  )
  @ApiNotFoundResponse({
    description:
      'Certification not found for this candidate, or certification area not found',
  })
  @ApiBadRequestResponse({
    description: 'Expiration date before issue date',
  })
  async update(
    @CurrentContact() contact: ContactEntity,
    @UuidParam('certificationId') certificationId: string,
    @Body() dto: UpdateContactCertificationDto,
  ): Promise<ApiResponseDto<ContactCertificationResponseDto>> {
    const certification =
      await this.contactCertificationsService.updateForContact(
        contact.contactId,
        certificationId,
        dto,
      );

    return {
      success: true,
      message: 'Certification updated successfully',
      data: certification,
    };
  }
}
