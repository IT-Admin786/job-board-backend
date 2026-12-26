import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  ContactResponseWithRelationsDto,
  EmployerProfileResponseDto,
  SaveEmployerAccountDto,
  UpdateEmployerAccountDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import {
  CurrentContact,
  EmployerAuth,
} from '@/shared/modules/authentication/decorator';

@Controller('employer')
@ApiTags('Employer Public')
export class EmployersPublicController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get('profile')
  @EmployerAuth()
  @ApiOperation({ summary: "Get the logged in employer's profile" })
  @ApiSuccessResponse(EmployerProfileResponseDto, 'Employer profile retrieved')
  async findProfile(
    @CurrentContact() currentEmployer: ContactEntity,
  ): Promise<ApiResponseDto<EmployerProfileResponseDto>> {
    const profile = await this.contactsService.findEmployerProfile(
      currentEmployer.contactId,
    );

    return {
      success: true,
      message: 'Employer profile retrieved',
      data: profile,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new employer account' })
  @ApiCreatedSuccessResponse(
    ContactResponseWithRelationsDto,
    'Employer account created successfully',
  )
  async saveEmployerAccount(
    @Body() dto: SaveEmployerAccountDto,
  ): Promise<ApiResponseDto<ContactResponseWithRelationsDto>> {
    const contact = await this.contactsService.saveEmployerAccount(dto);

    return {
      success: true,
      message: 'Employer account created successfully',
      data: contact,
    };
  }

  @Put()
  @EmployerAuth()
  @ApiOperation({
    summary: "Update the logged in employer's account",
    description:
      'Email and mobile cannot be changed here; sending either is refused with a 400. To change the email use /contact-info/send-otp and /contact-info/verify-otp.',
  })
  @ApiSuccessResponse(
    ContactResponseWithRelationsDto,
    'Employer account updated successfully',
  )
  async updateEmployerAccount(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: UpdateEmployerAccountDto,
  ): Promise<ApiResponseDto<ContactResponseWithRelationsDto>> {
    const contact = await this.contactsService.updateEmployerAccount(
      currentEmployer.contactId,
      dto,
    );

    return {
      success: true,
      message: 'Employer account updated successfully',
      data: contact,
    };
  }
}
