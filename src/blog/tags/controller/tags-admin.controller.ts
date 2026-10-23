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
  AdminTagResponseDto,
  CreateTagDto,
  FindTagDto,
  UpdateTagDto,
} from '@/blog/tags/dto';
import { TagsService } from '@/blog/tags/service';
import { TagWithStatus } from '@/blog/tags/types';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/tags')
@ApiTags('Tags Admin')
@StaffAuth()
export class TagsAdminController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  @ApiOperation({ summary: 'Find tags of any status based on filters' })
  @ApiPaginationResponse(AdminTagResponseDto, 'Tags fetched successfully')
  async findAll(
    @Query() dto: FindTagDto,
  ): Promise<ApiPaginationResponseDto<TagWithStatus>> {
    const { data, total } = await this.tagsService.findAll(dto);

    return {
      success: true,
      message: 'Tags fetched successfully',
      data,
      total,
    };
  }

  @Get(':tagId')
  @ApiOperation({ summary: 'Find tag of any status based on tag id' })
  @ApiSuccessResponse(AdminTagResponseDto, 'Tag found successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  async findById(
    @UuidParam('tagId') tagId: string,
  ): Promise<ApiResponseDto<TagWithStatus>> {
    const tag = await this.tagsService.findDetailById(tagId);

    return {
      success: true,
      message: 'Tag found successfully',
      data: tag,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new active tag' })
  @ApiCreatedSuccessResponse(AdminTagResponseDto, 'Tag created successfully')
  @ApiConflictResponse({ description: 'Tag with same name already exists' })
  async create(
    @Body() dto: CreateTagDto,
  ): Promise<ApiResponseDto<TagWithStatus>> {
    const tag = await this.tagsService.create(dto);

    return {
      success: true,
      message: 'Tag created successfully',
      data: tag,
    };
  }

  @Put(':tagId')
  @ApiOperation({ summary: 'Update tag data' })
  @ApiSuccessResponse(AdminTagResponseDto, 'Tag updated successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  @ApiConflictResponse({ description: 'Tag with same name already exists' })
  async update(
    @UuidParam('tagId') tagId: string,
    @Body() dto: UpdateTagDto,
  ): Promise<ApiResponseDto<TagWithStatus>> {
    const tag = await this.tagsService.update(tagId, dto);

    return {
      success: true,
      message: 'Tag updated successfully',
      data: tag,
    };
  }

  @Patch(':tagId/activate')
  @ApiOperation({
    summary: 'Activate the tag. Active tags can be assigned to blogs again.',
  })
  @ApiSuccessResponse(AdminTagResponseDto, 'Tag activated successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  @ApiConflictResponse({ description: 'Tag is already active' })
  async activate(
    @UuidParam('tagId') tagId: string,
  ): Promise<ApiResponseDto<TagWithStatus>> {
    const tag = await this.tagsService.activate(tagId);

    return {
      success: true,
      message: 'Tag activated successfully',
      data: tag,
    };
  }

  @Patch(':tagId/deactivate')
  @ApiOperation({
    summary:
      'Deactivate the tag. Deactivated tags stay on the blogs they are assigned to but cannot be assigned to more.',
  })
  @ApiSuccessResponse(AdminTagResponseDto, 'Tag deactivated successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  @ApiConflictResponse({ description: 'Tag is already inactive' })
  async deactivate(
    @UuidParam('tagId') tagId: string,
  ): Promise<ApiResponseDto<TagWithStatus>> {
    const tag = await this.tagsService.deactivate(tagId);

    return {
      success: true,
      message: 'Tag deactivated successfully',
      data: tag,
    };
  }

  @Delete(':tagId')
  @ApiOperation({ summary: 'Delete a tag that is not assigned to any blog' })
  @ApiSuccessResponseNoData('Tag deleted successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  @ApiConflictResponse({
    description: 'Tag is assigned to one or more blogs',
  })
  async delete(@UuidParam('tagId') tagId: string): Promise<ApiResponseDto> {
    await this.tagsService.delete(tagId);

    return {
      success: true,
      message: 'Tag deleted successfully',
    };
  }

  @Patch(':tagId/restore')
  @ApiOperation({ summary: 'Restore a deleted tag' })
  @ApiSuccessResponseNoData('Tag restored successfully')
  @ApiNotFoundResponse({ description: 'Tag not found' })
  async restore(@UuidParam('tagId') tagId: string): Promise<ApiResponseDto> {
    await this.tagsService.restore(tagId);

    return {
      success: true,
      message: 'Tag restored successfully',
    };
  }
}
