import { Body, Controller, Delete, Get, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AssignBlogTagsDto } from '@/blog/blog-tags/dto';
import { BlogTagsService } from '@/blog/blog-tags/service';
import { TagResponseDto } from '@/blog/tags/dto';
import { TagEntity } from '@/blog/tags/entity';
import {
  ApiSuccessArrayResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/blogs/:blogId/tags')
@ApiTags('Blog Tags Admin')
@StaffAuth()
export class BlogTagsAdminController {
  constructor(private readonly blogTagsService: BlogTagsService) {}

  @Get()
  @ApiOperation({ summary: 'Find tags of any status assigned to a blog' })
  @ApiSuccessArrayResponse(TagResponseDto)
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findAll(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<TagEntity[]>> {
    const tags = await this.blogTagsService.findAll(blogId);

    return {
      success: true,
      message: 'Blog tags fetched successfully',
      data: tags,
    };
  }

  @Post()
  @ApiOperation({
    summary:
      'Assign active tags to a blog. Returns all tags assigned to the blog',
  })
  @ApiSuccessArrayResponse(TagResponseDto)
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiBadRequestResponse({ description: 'Tags not found or inactive' })
  @ApiConflictResponse({ description: 'Tags already assigned to this blog' })
  async assign(
    @UuidParam('blogId') blogId: string,
    @Body() dto: AssignBlogTagsDto,
  ): Promise<ApiResponseDto<TagEntity[]>> {
    const tags = await this.blogTagsService.assign(blogId, dto);

    return {
      success: true,
      message: 'Tags assigned to blog successfully',
      data: tags,
    };
  }

  @Delete(':tagId')
  @ApiOperation({ summary: 'Remove a tag from a blog, keeping the tag itself' })
  @ApiSuccessResponseNoData('Tag removed from blog successfully')
  @ApiNotFoundResponse({
    description: 'Blog not found, or tag is not assigned to this blog',
  })
  async remove(
    @UuidParam('blogId') blogId: string,
    @UuidParam('tagId') tagId: string,
  ): Promise<ApiResponseDto> {
    await this.blogTagsService.remove(blogId, tagId);

    return {
      success: true,
      message: 'Tag removed from blog successfully',
    };
  }
}
