import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ChangeEmployerSchoolDto,
  ContactResponseWithRelationsDto,
  EmployerProfileResponseDto,
  SaveEmployerAccountDto,
  UpdateEmployerAccountDto,
  UpdateEmployerProfileDto,
} from '@/auth/contacts/dto';
import { ContactEntity } from '@/auth/contacts/entity';
import { ContactsService } from '@/auth/contacts/service';
import { IMAGE_MIME_TYPES } from '@/shared/constants';
import {
  ApiCreatedSuccessResponse,
  ApiSuccessResponse,
  UploadedFile,
  UploadFile,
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

  @Put('profile')
  @EmployerAuth()
  @ApiOperation({
    summary: "Update the logged in employer's profile and profile image",
    description:
      'multipart/form-data. Only the fields sent are changed. profileImage (JPG or PNG) replaces the current image.',
  })
  @ApiSuccessResponse(EmployerProfileResponseDto, 'Employer profile updated')
  @ApiBadRequestResponse({ description: 'Invalid field or image file' })
  @ApiConflictResponse({
    description: 'The LinkedIn URL belongs to another contact',
  })
  @UploadFile('profileImage', { bodyDto: UpdateEmployerProfileDto })
  async updateProfile(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: UpdateEmployerProfileDto,
    @UploadedFile({
      mimeTypes: IMAGE_MIME_TYPES,
      fieldName: 'profileImage',
      matchExtension: true,
      fileIsRequired: false,
    })
    profileImage?: Express.Multer.File,
  ): Promise<ApiResponseDto<EmployerProfileResponseDto>> {
    const profile = await this.contactsService.updateEmployerProfile(
      currentEmployer.contactId,
      dto,
      profileImage,
    );

    return {
      success: true,
      message: 'Employer profile updated',
      data: profile,
    };
  }

  @Put('profile/school')
  @EmployerAuth()
  @ApiOperation({
    summary: "Change the logged in employer's associated school",
    description:
      "Takes a verified school only. The employer is linked to it when one of their verified emails is on the school's website domain; otherwise school is null and its name is saved as unverifiedSchoolName.",
  })
  @ApiSuccessResponse(EmployerProfileResponseDto, 'Associated school changed')
  @ApiBadRequestResponse({ description: 'School not found or not verified' })
  async changeSchool(
    @CurrentContact() currentEmployer: ContactEntity,
    @Body() dto: ChangeEmployerSchoolDto,
  ): Promise<ApiResponseDto<EmployerProfileResponseDto>> {
    const profile = await this.contactsService.changeEmployerSchool(
      currentEmployer.contactId,
      dto,
    );

    return {
      success: true,
      message: 'Associated school changed',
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
