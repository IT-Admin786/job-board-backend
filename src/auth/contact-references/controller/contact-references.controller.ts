import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactReferenceResponseDto,
  CreateContactReferenceDto,
  DeleteManyContactReferencesDto,
  FindContactReferenceDto,
  UpdateContactReferenceDto,
  UpsertManyContactReferencesDto,
} from '@/auth/contact-references/dto';
import { ContactReferencesService } from '@/auth/contact-references/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-references')
@ApiTags('Contact References')
@StaffAuth()
export class ContactReferencesController {
  constructor(
    private readonly contactReferencesService: ContactReferencesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find contact references based on filters' })
  @ApiPaginationResponse(
    ContactReferenceResponseDto,
    'Contact references fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactReferenceDto,
  ): Promise<ApiPaginationResponseDto<ContactReferenceResponseDto>> {
    const { data, total } = await this.contactReferencesService.findAll(dto);

    return {
      success: true,
      message: 'Contact references fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactReferenceId')
  @ApiOperation({ summary: 'Find contact reference based on id' })
  @ApiSuccessResponse(
    ContactReferenceResponseDto,
    'Contact reference found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact reference not found' })
  async findById(
    @UuidParam('contactReferenceId') contactReferenceId: string,
  ): Promise<ApiResponseDto<ContactReferenceResponseDto>> {
    const reference =
      await this.contactReferencesService.findById(contactReferenceId);

    return {
      success: true,
      message: 'Contact reference found successfully',
      data: reference,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact reference' })
  @ApiCreatedSuccessResponse(
    ContactReferenceResponseDto,
    'Contact reference created successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact not found' })
  @ApiBadRequestResponse({ description: 'To date is before from date' })
  @ApiConflictResponse({
    description: 'Reference with same email or mobile exists for this contact',
  })
  async create(
    @Body() dto: CreateContactReferenceDto,
  ): Promise<ApiResponseDto<ContactReferenceResponseDto>> {
    const reference = await this.contactReferencesService.create(dto);

    return {
      success: true,
      message: 'Contact reference created successfully',
      data: reference,
    };
  }

  // Declared before the :contactReferenceId routes so "bulk" isn't matched
  // as an id.
  @Put('bulk')
  @ApiOperation({ summary: 'Create and replace contact references in bulk' })
  @ApiPaginationResponse(
    ContactReferenceResponseDto,
    'Contact references saved successfully',
  )
  @ApiBadRequestResponse({
    description: 'Invalid date range or duplicate email or mobile in request',
  })
  @ApiNotFoundResponse({ description: 'Contact or reference not found' })
  @ApiConflictResponse({
    description: 'Reference with same email or mobile exists for this contact',
  })
  async upsertMany(
    @Body() dto: UpsertManyContactReferencesDto,
  ): Promise<ApiPaginationResponseDto<ContactReferenceResponseDto>> {
    const references = await this.contactReferencesService.upsertMany(dto);

    return {
      success: true,
      message: 'Contact references saved successfully',
      data: references,
      total: references.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Delete contact references in bulk' })
  @ApiSuccessResponseNoData('Contact references deleted successfully')
  @ApiNotFoundResponse({ description: 'Reference not found for this contact' })
  async deleteMany(
    @Body() dto: DeleteManyContactReferencesDto,
  ): Promise<ApiResponseDto> {
    await this.contactReferencesService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Contact references deleted successfully',
    };
  }

  @Put(':contactReferenceId')
  @ApiOperation({ summary: 'Update contact reference data' })
  @ApiSuccessResponse(
    ContactReferenceResponseDto,
    'Contact reference updated successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact reference not found' })
  @ApiBadRequestResponse({ description: 'To date is before from date' })
  @ApiConflictResponse({
    description: 'Reference with same email or mobile exists for this contact',
  })
  async update(
    @UuidParam('contactReferenceId') contactReferenceId: string,
    @Body() dto: UpdateContactReferenceDto,
  ): Promise<ApiResponseDto<ContactReferenceResponseDto>> {
    const reference = await this.contactReferencesService.update(
      contactReferenceId,
      dto,
    );

    return {
      success: true,
      message: 'Contact reference updated successfully',
      data: reference,
    };
  }

  @Delete(':contactReferenceId')
  @ApiOperation({ summary: 'Delete contact reference data' })
  @ApiSuccessResponseNoData('Contact reference deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact reference not found' })
  async delete(
    @UuidParam('contactReferenceId') contactReferenceId: string,
  ): Promise<ApiResponseDto> {
    await this.contactReferencesService.delete(contactReferenceId);

    return {
      success: true,
      message: 'Contact reference deleted successfully',
    };
  }
}
