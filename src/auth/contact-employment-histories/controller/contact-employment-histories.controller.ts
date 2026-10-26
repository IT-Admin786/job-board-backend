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
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  ContactEmploymentHistoryResponseDto,
  CreateContactEmploymentHistoryDto,
  DeleteManyContactEmploymentHistoriesDto,
  FindContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
  UpsertManyContactEmploymentHistoriesDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/contact-employment-histories')
@ApiTags('Contact Employment Histories')
@StaffAuth()
export class ContactEmploymentHistoriesController {
  constructor(
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find contact employment histories based on filters',
  })
  @ApiPaginationResponse(
    ContactEmploymentHistoryResponseDto,
    'Contact employment histories fetched successfully',
  )
  async findAll(
    @Query() dto: FindContactEmploymentHistoryDto,
  ): Promise<ApiPaginationResponseDto<ContactEmploymentHistoryResponseDto>> {
    const { data, total } =
      await this.contactEmploymentHistoriesService.findAll(dto);

    return {
      success: true,
      message: 'Contact employment histories fetched successfully',
      data,
      total,
    };
  }

  @Get(':contactEmploymentHistoryId')
  @ApiOperation({ summary: 'Find contact employment history based on id' })
  @ApiSuccessResponse(
    ContactEmploymentHistoryResponseDto,
    'Contact employment history found successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact employment history not found' })
  async findById(
    @UuidParam('contactEmploymentHistoryId') contactEmploymentHistoryId: string,
  ): Promise<ApiResponseDto<ContactEmploymentHistoryResponseDto>> {
    const employmentHistory =
      await this.contactEmploymentHistoriesService.findById(
        contactEmploymentHistoryId,
      );

    return {
      success: true,
      message: 'Contact employment history found successfully',
      data: employmentHistory,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new contact employment history' })
  @ApiCreatedSuccessResponse(
    ContactEmploymentHistoryResponseDto,
    'Contact employment history created successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact or school not found' })
  @ApiBadRequestResponse({
    description: 'To date is before from date',
  })
  async create(
    @Body() dto: CreateContactEmploymentHistoryDto,
  ): Promise<ApiResponseDto<ContactEmploymentHistoryResponseDto>> {
    const employmentHistory =
      await this.contactEmploymentHistoriesService.create(dto);

    return {
      success: true,
      message: 'Contact employment history created successfully',
      data: employmentHistory,
    };
  }

  // Declared before the :contactEmploymentHistoryId routes so "bulk" isn't
  // matched as an id.
  @Put('bulk')
  @ApiOperation({
    summary: 'Create and replace contact employment histories in bulk',
  })
  @ApiPaginationResponse(
    ContactEmploymentHistoryResponseDto,
    'Contact employment histories saved successfully',
  )
  @ApiNotFoundResponse({
    description: 'Contact, school or employment history not found',
  })
  @ApiBadRequestResponse({
    description: 'Missing school or to date before from date',
  })
  async upsertMany(
    @Body() dto: UpsertManyContactEmploymentHistoriesDto,
  ): Promise<ApiPaginationResponseDto<ContactEmploymentHistoryResponseDto>> {
    const employmentHistories =
      await this.contactEmploymentHistoriesService.upsertMany(dto);

    return {
      success: true,
      message: 'Contact employment histories saved successfully',
      data: employmentHistories,
      total: employmentHistories.length,
    };
  }

  @Delete('bulk')
  @ApiOperation({ summary: 'Delete contact employment histories in bulk' })
  @ApiSuccessResponseNoData('Contact employment histories deleted successfully')
  @ApiNotFoundResponse({
    description: 'Employment history not found for this contact',
  })
  async deleteMany(
    @Body() dto: DeleteManyContactEmploymentHistoriesDto,
  ): Promise<ApiResponseDto> {
    await this.contactEmploymentHistoriesService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Contact employment histories deleted successfully',
    };
  }

  @Put(':contactEmploymentHistoryId')
  @ApiOperation({ summary: 'Update contact employment history data' })
  @ApiSuccessResponse(
    ContactEmploymentHistoryResponseDto,
    'Contact employment history updated successfully',
  )
  @ApiNotFoundResponse({ description: 'Contact employment history not found' })
  @ApiBadRequestResponse({
    description: 'To date is before from date',
  })
  async update(
    @UuidParam('contactEmploymentHistoryId') contactEmploymentHistoryId: string,
    @Body() dto: UpdateContactEmploymentHistoryDto,
  ): Promise<ApiResponseDto<ContactEmploymentHistoryResponseDto>> {
    const employmentHistory =
      await this.contactEmploymentHistoriesService.update(
        contactEmploymentHistoryId,
        dto,
      );

    return {
      success: true,
      message: 'Contact employment history updated successfully',
      data: employmentHistory,
    };
  }

  @Delete(':contactEmploymentHistoryId')
  @ApiOperation({ summary: 'Delete contact employment history data' })
  @ApiSuccessResponseNoData('Contact employment history deleted successfully')
  @ApiNotFoundResponse({ description: 'Contact employment history not found' })
  async delete(
    @UuidParam('contactEmploymentHistoryId') contactEmploymentHistoryId: string,
  ): Promise<ApiResponseDto> {
    await this.contactEmploymentHistoriesService.delete(
      contactEmploymentHistoryId,
    );

    return {
      success: true,
      message: 'Contact employment history deleted successfully',
    };
  }
}
