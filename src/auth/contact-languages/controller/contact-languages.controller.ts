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
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactLanguageResponseDto,
  CreateContactLanguageDto,
  DeleteManyContactLanguagesDto,
  FindContactLanguageDto,
  UpdateContactLanguageDto,
  UpsertManyContactLanguagesDto,
} from '@/auth/contact-languages/dto';
import { ContactLanguagesService } from '@/auth/contact-languages/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-languages')
@ApiTags('Contact Languages')
@StaffAuth()
export class ContactLanguagesController {
  constructor(
    private readonly contactLanguagesService: ContactLanguagesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find contact languages based on filters' })
  @ApiPaginationResponse(
    ContactLanguageResponseDto,
    'Contact languages fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactLanguageDto,
  ): Promise<ApiPaginationResponseDto<ContactLanguageResponseDto>> {
    const { data, total } = await this.contactLanguagesService.findAll(dto);

    return {
      success: true,
      message: 'Contact languages fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactLanguageId')
  @ApiOperation({ summary: 'Find contact language based on id' })
  @ApiSuccessResponse(
    ContactLanguageResponseDto,
    'Contact language found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact language not found' })
  async findById(
    @UuidParam('contactLanguageId') contactLanguageId: string,
  ): Promise<ApiResponseDto<ContactLanguageResponseDto>> {
    const language =
      await this.contactLanguagesService.findById(contactLanguageId);

    return {
      success: true,
      message: 'Contact language found successfully',
      data: language,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact language' })
  @ApiCreatedSuccessResponse(
    ContactLanguageResponseDto,
    'Contact language created successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact or language not found' })
  @ApiConflictResponse({
    description: 'Language already added for this contact',
  })
  async create(
    @Body() dto: CreateContactLanguageDto,
  ): Promise<ApiResponseDto<ContactLanguageResponseDto>> {
    const language = await this.contactLanguagesService.create(dto);

    return {
      success: true,
      message: 'Contact language created successfully',
      data: language,
    };
  }

  // Declared before the :contactLanguageId routes so "bulk" isn't matched
  // as an id.
  @Put('bulk')
  @ApiOperation({ summary: 'Create and replace contact languages in bulk' })
  @ApiPaginationResponse(
    ContactLanguageResponseDto,
    'Contact languages saved successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact or language not found' })
  @ApiConflictResponse({
    description: 'Language already added for this contact',
  })
  async upsertMany(
    @Body() dto: UpsertManyContactLanguagesDto,
  ): Promise<ApiPaginationResponseDto<ContactLanguageResponseDto>> {
    const languages = await this.contactLanguagesService.upsertMany(dto);

    return {
      success: true,
      message: 'Contact languages saved successfully',
      data: languages,
      total: languages.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Delete contact languages in bulk' })
  @ApiSuccessResponseNoData('Contact languages deleted successfully')
  @ApiNotFoundResponse({ description: 'Language not found for this contact' })
  async deleteMany(
    @Body() dto: DeleteManyContactLanguagesDto,
  ): Promise<ApiResponseDto> {
    await this.contactLanguagesService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Contact languages deleted successfully',
    };
  }

  @Put(':contactLanguageId')
  @ApiOperation({ summary: 'Update contact language data' })
  @ApiSuccessResponse(
    ContactLanguageResponseDto,
    'Contact language updated successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact language not found' })
  @ApiConflictResponse({
    description: 'Language already added for this contact',
  })
  async update(
    @UuidParam('contactLanguageId') contactLanguageId: string,
    @Body() dto: UpdateContactLanguageDto,
  ): Promise<ApiResponseDto<ContactLanguageResponseDto>> {
    const language = await this.contactLanguagesService.update(
      contactLanguageId,
      dto,
    );

    return {
      success: true,
      message: 'Contact language updated successfully',
      data: language,
    };
  }

  @Delete(':contactLanguageId')
  @ApiOperation({ summary: 'Delete contact language data' })
  @ApiSuccessResponseNoData('Contact language deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact language not found' })
  async delete(
    @UuidParam('contactLanguageId') contactLanguageId: string,
  ): Promise<ApiResponseDto> {
    await this.contactLanguagesService.delete(contactLanguageId);

    return {
      success: true,
      message: 'Contact language deleted successfully',
    };
  }
}
