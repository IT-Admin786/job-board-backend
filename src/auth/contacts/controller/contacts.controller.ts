import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  ContactResponseDto,
  ContactResponseWithRelationsDto,
  CreateContactDto,
  FindContactDto,
  UpdateContactDto,
} from '@/auth/contacts/dto';
import { ContactsService } from '@/auth/contacts/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contacts')
@ApiTags('Contacts (Completed)')
@StaffAuth()
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new contact' })
  @ApiCreatedSuccessResponse(ContactResponseDto, 'Contact created successfully')
  async create(
    @Body() createContactDto: CreateContactDto,
  ): Promise<ApiResponseDto<ContactResponseDto>> {
    const contact = await this.contactsService.create(createContactDto);

    return {
      success: true,
      message: 'Contact created successfully',
      data: contact,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Find contacts based on filters' })
  @ApiPaginationResponse(
    ContactResponseWithRelationsDto,
    'Contacts fetched successfully',
  )
  async findAll(
    @Query() findContactDto: FindContactDto,
  ): Promise<ApiPaginationResponseDto<ContactResponseWithRelationsDto>> {
    const { data, total } = await this.contactsService.findAll(findContactDto);

    return {
      success: true,
      message: 'Contacts fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactId')
  @ApiOperation({ summary: 'Find one contact based on contact id' })
  @ApiSuccessResponse(ContactResponseDto, 'Contact fetched successfully')
  async findOneById(
    @UuidParam('contactId') contactId: string,
  ): Promise<ApiResponseDto<ContactResponseWithRelationsDto>> {
    const contact = await this.contactsService.findOneById(contactId);

    return {
      success: true,
      message: 'Contact fetched successfully',
      data: contact,
    };
  }

  @Put(':contactId')
  @ApiOperation({ summary: 'Update contact data' })
  @ApiSuccessResponse(ContactResponseDto, 'Contact updated successfully')
  async update(
    @UuidParam('contactId') contactId: string,
    @Body() updateContactDto: UpdateContactDto,
  ): Promise<ApiResponseDto<ContactResponseDto>> {
    const contact = await this.contactsService.update(
      contactId,
      updateContactDto,
    );

    return {
      success: true,
      message: 'Contact updated successfully',
      data: contact,
    };
  }

  @Delete(':contactId')
  @ApiOperation({ summary: 'Soft delete a contact' })
  @ApiSuccessResponseNoData('Contact deleted successfully')
  async remove(
    @UuidParam('contactId') contactId: string,
  ): Promise<ApiResponseDto> {
    await this.contactsService.remove(contactId);

    return {
      success: true,
      message: 'Contact deleted successfully',
    };
  }

  @Patch(':contactId/restore')
  @ApiOperation({ summary: 'Restore a soft deleted contact' })
  @ApiSuccessResponseNoData('Contact restored successfully')
  async restore(
    @UuidParam('contactId') contactId: string,
  ): Promise<ApiResponseDto> {
    await this.contactsService.restore(contactId);

    return {
      success: true,
      message: 'Contact restored successfully',
    };
  }

  @Patch(':contactId/deactivate')
  @ApiOperation({ summary: 'Deactivate a contact' })
  @ApiSuccessResponse(ContactResponseDto, 'Contact deactivated successfully')
  async deactivate(
    @UuidParam('contactId') contactId: string,
  ): Promise<ApiResponseDto<ContactResponseDto>> {
    const contact = await this.contactsService.deactivate(contactId);

    return {
      success: true,
      message: 'Contact deactivated successfully',
      data: contact,
    };
  }

  @Patch(':contactId/activate')
  @ApiOperation({ summary: 'Activate a contact' })
  @ApiSuccessResponse(ContactResponseDto, 'Contact activated successfully')
  async activate(
    @UuidParam('contactId') contactId: string,
  ): Promise<ApiResponseDto<ContactResponseDto>> {
    const contact = await this.contactsService.activate(contactId);

    return {
      success: true,
      message: 'Contact activated successfully',
      data: contact,
    };
  }
}
