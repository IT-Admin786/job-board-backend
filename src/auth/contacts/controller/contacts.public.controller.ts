import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CandidateApplicationAutofillResponseDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';

@Controller('contacts')
@ApiTags('Contacts Public')
export class ContactsPublicController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get('application-autofill')
  @ContactAuth()
  @ApiOperation({
    summary: "Get a candidate's saved data to prefill the job application form",
    description:
      'Only the fields the application form takes: primary email and mobile, home address, educations, employment histories, certifications, the primary resume url and the latest cover letter.',
  })
  @ApiSuccessResponse(
    CandidateApplicationAutofillResponseDto,
    'Application autofill fetched successfully',
  )
  async findApplicationAutofill(
    @CurrentContact() contact: ContactEntity,
  ): Promise<ApiResponseDto<CandidateApplicationAutofillResponseDto>> {
    const data = await this.contactsService.findApplicationAutofill(
      contact.contactId,
    );

    return {
      success: true,
      message: 'Application autofill fetched successfully',
      data,
    };
  }
}
