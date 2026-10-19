import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactAddressResponseDto,
  CreateContactAddressDto,
  FindContactAddressDto,
  UpdateContactAddressDto,
} from '@/auth/contact-addresses/dto';
import { ContactAddressEntity } from '@/auth/contact-addresses/entity';
import { ContactAddressesService } from '@/auth/contact-addresses/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-addresses')
@ApiTags('Contact Addresses')
@StaffAuth()
export class ContactAddressesController {
  constructor(
    private readonly contactAddressesService: ContactAddressesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find contact addresses based on filters' })
  @ApiPaginationResponse(
    ContactAddressResponseDto,
    'Contact addresses fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactAddressDto,
  ): Promise<ApiPaginationResponseDto<ContactAddressEntity>> {
    const { data, total } = await this.contactAddressesService.findAll(dto);

    return {
      success: true,
      message: 'Contact addresses fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactAddressId')
  @ApiOperation({ summary: 'Find contact address based on id' })
  @ApiSuccessResponse(
    ContactAddressResponseDto,
    'Contact address found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact address not found' })
  async findById(
    @UuidParam('contactAddressId') contactAddressId: string,
  ): Promise<ApiResponseDto<ContactAddressEntity>> {
    const address =
      await this.contactAddressesService.findById(contactAddressId);

    return {
      success: true,
      message: 'Contact address found successfully',
      data: address,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact address' })
  @ApiCreatedSuccessResponse(
    ContactAddressResponseDto,
    'Contact address created successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact not found' })
  @ApiConflictResponse({
    description: 'Address with same label already exists for this contact',
  })
  async create(
    @Body() dto: CreateContactAddressDto,
  ): Promise<ApiResponseDto<ContactAddressEntity>> {
    const address = await this.contactAddressesService.create(dto);

    return {
      success: true,
      message: 'Contact address created successfully',
      data: address,
    };
  }

  @Patch(':contactAddressId')
  @ApiOperation({ summary: 'Update contact address data' })
  @ApiSuccessResponse(
    ContactAddressResponseDto,
    'Contact address updated successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact address not found' })
  @ApiConflictResponse({
    description: 'Address with same label already exists for this contact',
  })
  async update(
    @UuidParam('contactAddressId') contactAddressId: string,
    @Body() dto: UpdateContactAddressDto,
  ): Promise<ApiResponseDto<ContactAddressEntity>> {
    const address = await this.contactAddressesService.update(
      contactAddressId,
      dto,
    );

    return {
      success: true,
      message: 'Contact address updated successfully',
      data: address,
    };
  }

  @Delete(':contactAddressId')
  @ApiOperation({ summary: 'Delete contact address data' })
  @ApiSuccessResponseNoData('Contact address deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact address not found' })
  async delete(
    @UuidParam('contactAddressId') contactAddressId: string,
  ): Promise<ApiResponseDto> {
    await this.contactAddressesService.delete(contactAddressId);

    return {
      success: true,
      message: 'Contact address deleted successfully',
    };
  }
}
