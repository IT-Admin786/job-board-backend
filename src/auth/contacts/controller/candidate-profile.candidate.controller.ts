import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CandidateProfileResponseDto } from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  ContactAuth,
  CurrentContact,
} from '@/shared/modules/authentication/decorator';

// Full profile of the logged-in candidate, read in one call.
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
}
