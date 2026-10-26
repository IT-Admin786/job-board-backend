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
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactCertificationResponseDto,
  CreateContactCertificationDto,
  DeleteManyContactCertificationsDto,
  FindContactCertificationDto,
  UpdateContactCertificationDto,
  UpsertManyContactCertificationsDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-certifications')
@ApiTags('Contact Certifications')
@StaffAuth()
export class ContactCertificationsController {
  constructor(
    private readonly contactCertificationsService: ContactCertificationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find contact certifications based on filters' })
  @ApiPaginationResponse(
    ContactCertificationResponseDto,
    'Contact certifications fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactCertificationDto,
  ): Promise<ApiPaginationResponseDto<ContactCertificationResponseDto>> {
    const { data, total } =
      await this.contactCertificationsService.findAll(dto);

    return {
      success: true,
      message: 'Contact certifications fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactCertificationId')
  @ApiOperation({ summary: 'Find contact certification based on id' })
  @ApiSuccessResponse(
    ContactCertificationResponseDto,
    'Contact certification found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact certification not found' })
  async findById(
    @UuidParam('contactCertificationId') contactCertificationId: string,
  ): Promise<ApiResponseDto<ContactCertificationResponseDto>> {
    const certification = await this.contactCertificationsService.findById(
      contactCertificationId,
    );

    return {
      success: true,
      message: 'Contact certification found successfully',
      data: certification,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact certification' })
  @ApiCreatedSuccessResponse(
    ContactCertificationResponseDto,
    'Contact certification created successfully',
  )
  @ApiNotFoundResponse({
    description: 'Contact or certification area not found',
  })
  @ApiBadRequestResponse({
    description:
      'Certification area missing or expiration date before issue date',
  })
  async create(
    @Body() dto: CreateContactCertificationDto,
  ): Promise<ApiResponseDto<ContactCertificationResponseDto>> {
    const certification = await this.contactCertificationsService.create(dto);

    return {
      success: true,
      message: 'Contact certification created successfully',
      data: certification,
    };
  }

  // Declared before the :contactCertificationId routes so "bulk" isn't
  // matched as an id.
  @Put('bulk')
  @ApiOperation({
    summary: 'Create and replace contact certifications in bulk',
  })
  @ApiPaginationResponse(
    ContactCertificationResponseDto,
    'Contact certifications saved successfully',
  )
  @ApiNotFoundResponse({
    description: 'Contact, certification or certification area not found',
  })
  @ApiBadRequestResponse({
    description:
      'Missing certification area or expiration date before issue date',
  })
  async upsertMany(
    @Body() dto: UpsertManyContactCertificationsDto,
  ): Promise<ApiPaginationResponseDto<ContactCertificationResponseDto>> {
    const certifications =
      await this.contactCertificationsService.upsertMany(dto);

    return {
      success: true,
      message: 'Contact certifications saved successfully',
      data: certifications,
      total: certifications.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Delete contact certifications in bulk' })
  @ApiSuccessResponseNoData('Contact certifications deleted successfully')
  @ApiNotFoundResponse({
    description: 'Certification not found for this contact',
  })
  async deleteMany(
    @Body() dto: DeleteManyContactCertificationsDto,
  ): Promise<ApiResponseDto> {
    await this.contactCertificationsService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Contact certifications deleted successfully',
    };
  }

  @Patch(':contactCertificationId')
  @ApiOperation({ summary: 'Update contact certification data' })
  @ApiSuccessResponse(
    ContactCertificationResponseDto,
    'Contact certification updated successfully',
  )
  @ApiNotFoundResponse({
    description: 'Contact certification or certification area not found',
  })
  @ApiBadRequestResponse({
    description: 'Expiration date before issue date',
  })
  async update(
    @UuidParam('contactCertificationId') contactCertificationId: string,
    @Body() dto: UpdateContactCertificationDto,
  ): Promise<ApiResponseDto<ContactCertificationResponseDto>> {
    const certification = await this.contactCertificationsService.update(
      contactCertificationId,
      dto,
    );

    return {
      success: true,
      message: 'Contact certification updated successfully',
      data: certification,
    };
  }

  @Delete(':contactCertificationId')
  @ApiOperation({ summary: 'Delete contact certification data' })
  @ApiSuccessResponseNoData('Contact certification deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact certification not found' })
  async delete(
    @UuidParam('contactCertificationId') contactCertificationId: string,
  ): Promise<ApiResponseDto> {
    await this.contactCertificationsService.delete(contactCertificationId);

    return {
      success: true,
      message: 'Contact certification deleted successfully',
    };
  }
}
