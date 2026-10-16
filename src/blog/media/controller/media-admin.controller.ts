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
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import {
  CreateMediaDto,
  FindMediaDto,
  MediaResponseDto,
  UpdateMediaDto,
} from '@/blog/media/dto';
import { MediaEntity } from '@/blog/media/entity';
import { MediaService } from '@/blog/media/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadFile,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
];

// Admin only: there is no public media listing, since it would expose media
// of draft blogs. Published blogs return their media in the blog response.
@Controller('admin/media')
@ApiTags('Media Admin')
@StaffAuth()
export class MediaAdminController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @ApiOperation({ summary: 'Find media based on filters' })
  @ApiPaginationResponse(MediaResponseDto, 'Media fetched successfully')
  async findAll(
    @Query() dto: FindMediaDto,
  ): Promise<ApiPaginationResponseDto<MediaEntity>> {
    const { data, total } = await this.mediaService.findAll(dto);

    return {
      success: true,
      message: 'Media fetched successfully',
      data,
      total,
    };
  }

  @Get(':mediaId')
  @ApiOperation({ summary: 'Find media based on media id' })
  @ApiSuccessResponse(MediaResponseDto, 'Media found successfully')
  @ApiNotFoundResponse({ description: 'Media not found' })
  async findById(
    @UuidParam('mediaId') mediaId: string,
  ): Promise<ApiResponseDto<MediaEntity>> {
    const media = await this.mediaService.findDetailById(mediaId);

    return {
      success: true,
      message: 'Media found successfully',
      data: media,
    };
  }

  @Post()
  @ApiOperation({
    summary:
      'Upload an image, video, document or text file to the media library',
  })
  @ApiCreatedSuccessResponse(MediaResponseDto, 'Media uploaded successfully')
  @ApiUnprocessableEntityResponse({
    description: 'File is missing, too large or of an unsupported type',
  })
  @UploadFile('file', { bodyDto: CreateMediaDto })
  async create(
    @Body() dto: CreateMediaDto,
    @UploadedFile({ mimeTypes: MEDIA_MIME_TYPES })
    file: Express.Multer.File,
  ): Promise<ApiResponseDto<MediaEntity>> {
    const media = await this.mediaService.upload(file, dto);

    return {
      success: true,
      message: 'Media uploaded successfully',
      data: media,
    };
  }

  @Put(':mediaId')
  @ApiOperation({
    summary: 'Update media metadata, and replace its file if one is provided',
  })
  @ApiSuccessResponse(MediaResponseDto, 'Media updated successfully')
  @ApiNotFoundResponse({ description: 'Media not found' })
  @ApiUnprocessableEntityResponse({
    description: 'File is too large or of an unsupported type',
  })
  @UploadFile('file', { bodyDto: UpdateMediaDto })
  async update(
    @UuidParam('mediaId') mediaId: string,
    @Body() dto: UpdateMediaDto,
    @UploadedFile({ mimeTypes: MEDIA_MIME_TYPES, fileIsRequired: false })
    file?: Express.Multer.File,
  ): Promise<ApiResponseDto<MediaEntity>> {
    const media = await this.mediaService.update(mediaId, dto, file);

    return {
      success: true,
      message: 'Media updated successfully',
      data: media,
    };
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Delete media that is not assigned to any blog' })
  @ApiSuccessResponseNoData('Media deleted successfully')
  @ApiNotFoundResponse({ description: 'Media not found' })
  @ApiConflictResponse({
    description: 'Media is assigned to one or more blogs',
  })
  async delete(@UuidParam('mediaId') mediaId: string): Promise<ApiResponseDto> {
    await this.mediaService.delete(mediaId);

    return {
      success: true,
      message: 'Media deleted successfully',
    };
  }

  @Patch(':mediaId/restore')
  @ApiOperation({ summary: 'Restore deleted media' })
  @ApiSuccessResponseNoData('Media restored successfully')
  @ApiNotFoundResponse({ description: 'Media not found' })
  async restore(
    @UuidParam('mediaId') mediaId: string,
  ): Promise<ApiResponseDto> {
    await this.mediaService.restore(mediaId);

    return {
      success: true,
      message: 'Media restored successfully',
    };
  }
}
