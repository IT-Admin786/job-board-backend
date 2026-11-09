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
  CreateLanguageDto,
  FindLanguageDto,
  LanguageResponseDto,
  UpdateLanguageDto,
} from '@/common/languages/dto';
import { LanguageEntity } from '@/common/languages/entity';
import { LanguagesService } from '@/common/languages/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/languages')
@ApiTags('Languages (Completed)')
@StaffAuth()
export class LanguagesController {
  constructor(private readonly languagesService: LanguagesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find languages based on filters (default show active data)',
  })
  @ApiPaginationResponse(LanguageResponseDto, 'Languages fetched successfully')
  async findAll(
    @Query() dto: FindLanguageDto,
  ): Promise<ApiPaginationResponseDto<LanguageEntity>> {
    const { data, total } = await this.languagesService.findAll(dto);

    return {
      success: true,
      message: 'Languages fetched successfully',
      data,
      total,
    };
  }

  @Get(':languageId')
  @ApiOperation({ summary: 'Find language based on language id' })
  @ApiSuccessResponse(LanguageResponseDto, 'Language found successfully')
  async findById(
    @UuidParam('languageId') languageId: string,
  ): Promise<ApiResponseDto<LanguageEntity>> {
    const language = await this.languagesService.findById(languageId);

    return {
      success: true,
      message: 'Language found successfully',
      data: language,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new language' })
  @ApiCreatedSuccessResponse(
    LanguageResponseDto,
    'Language created successfully',
  )
  async create(
    @Body() dto: CreateLanguageDto,
  ): Promise<ApiResponseDto<LanguageEntity>> {
    const language = await this.languagesService.create(dto);

    return {
      success: true,
      message: 'Language created successfully',
      data: language,
    };
  }

  @Put(':languageId')
  @ApiOperation({ summary: 'Update language data' })
  @ApiSuccessResponse(LanguageResponseDto, 'Language updated successfully')
  async update(
    @UuidParam('languageId') languageId: string,
    @Body() dto: UpdateLanguageDto,
  ): Promise<ApiResponseDto<LanguageEntity>> {
    const language = await this.languagesService.update(languageId, dto);

    return {
      success: true,
      message: 'Language updated successfully',
      data: language,
    };
  }

  @Delete(':languageId')
  @ApiOperation({ summary: 'Delete language data' })
  @ApiSuccessResponse(LanguageResponseDto, 'Language deleted successfully')
  async delete(
    @UuidParam('languageId') languageId: string,
  ): Promise<ApiResponseDto<LanguageEntity>> {
    const language = await this.languagesService.delete(languageId);

    return {
      success: true,
      message: 'Language deleted successfully',
      data: language,
    };
  }

  @Patch(':languageId/restore')
  @ApiOperation({ summary: 'Restore language data' })
  @ApiSuccessResponse(LanguageResponseDto, 'Language restored successfully')
  async restore(
    @UuidParam('languageId') languageId: string,
  ): Promise<ApiResponseDto<LanguageEntity>> {
    const language = await this.languagesService.restore(languageId);

    return {
      success: true,
      message: 'Language restored successfully',
      data: language,
    };
  }
}
