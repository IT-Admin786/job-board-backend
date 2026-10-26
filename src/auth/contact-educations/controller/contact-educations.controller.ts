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
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactEducationResponseDto,
  CreateContactEducationDto,
  DeleteManyContactEducationsDto,
  FindContactEducationDto,
  UpdateContactEducationDto,
  UpsertManyContactEducationsDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationsService } from '@/auth/contact-educations/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-educations')
@ApiTags('Contact Educations')
@StaffAuth()
export class ContactEducationsController {
  constructor(
    private readonly contactEducationsService: ContactEducationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find contact educations based on filters' })
  @ApiPaginationResponse(
    ContactEducationResponseDto,
    'Contact educations fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactEducationDto,
  ): Promise<ApiPaginationResponseDto<ContactEducationResponseDto>> {
    const { data, total } = await this.contactEducationsService.findAll(dto);

    return {
      success: true,
      message: 'Contact educations fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactEducationId')
  @ApiOperation({ summary: 'Find contact education based on id' })
  @ApiSuccessResponse(
    ContactEducationResponseDto,
    'Contact education found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact education not found' })
  async findById(
    @UuidParam('contactEducationId') contactEducationId: string,
  ): Promise<ApiResponseDto<ContactEducationResponseDto>> {
    const education =
      await this.contactEducationsService.findById(contactEducationId);

    return {
      success: true,
      message: 'Contact education found successfully',
      data: education,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact education' })
  @ApiCreatedSuccessResponse(
    ContactEducationResponseDto,
    'Contact education created successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact or school type not found' })
  @ApiConflictResponse({
    description: 'Contact already has a currently pursuing education',
  })
  async create(
    @Body() dto: CreateContactEducationDto,
  ): Promise<ApiResponseDto<ContactEducationResponseDto>> {
    const education = await this.contactEducationsService.create(dto);

    return {
      success: true,
      message: 'Contact education created successfully',
      data: education,
    };
  }

  @Put('bulk')
  @ApiOperation({ summary: 'Create and replace contact educations in bulk' })
  @ApiPaginationResponse(
    ContactEducationResponseDto,
    'Contact educations saved successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact or education not found' })
  @ApiConflictResponse({
    description: 'More than one education is currently pursuing',
  })
  async upsertMany(
    @Body() dto: UpsertManyContactEducationsDto,
  ): Promise<ApiPaginationResponseDto<ContactEducationResponseDto>> {
    const educations = await this.contactEducationsService.upsertMany(dto);

    return {
      success: true,
      message: 'Contact educations saved successfully',
      data: educations,
      total: educations.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Delete contact educations in bulk' })
  @ApiSuccessResponseNoData('Contact educations deleted successfully')
  @ApiNotFoundResponse({ description: 'Education not found for this contact' })
  async deleteMany(
    @Body() dto: DeleteManyContactEducationsDto,
  ): Promise<ApiResponseDto> {
    await this.contactEducationsService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Contact educations deleted successfully',
    };
  }

  @Patch(':contactEducationId')
  @ApiOperation({ summary: 'Update contact education data' })
  @ApiSuccessResponse(
    ContactEducationResponseDto,
    'Contact education updated successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact education not found' })
  @ApiConflictResponse({
    description: 'Contact already has a currently pursuing education',
  })
  async update(
    @UuidParam('contactEducationId') contactEducationId: string,
    @Body() dto: UpdateContactEducationDto,
  ): Promise<ApiResponseDto<ContactEducationResponseDto>> {
    const education = await this.contactEducationsService.update(
      contactEducationId,
      dto,
    );

    return {
      success: true,
      message: 'Contact education updated successfully',
      data: education,
    };
  }

  @Delete(':contactEducationId')
  @ApiOperation({ summary: 'Delete contact education data' })
  @ApiSuccessResponseNoData('Contact education deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact education not found' })
  async delete(
    @UuidParam('contactEducationId') contactEducationId: string,
  ): Promise<ApiResponseDto> {
    await this.contactEducationsService.delete(contactEducationId);

    return {
      success: true,
      message: 'Contact education deleted successfully',
    };
  }
}
