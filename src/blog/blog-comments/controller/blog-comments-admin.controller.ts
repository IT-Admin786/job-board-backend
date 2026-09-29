import { Controller, Delete, Get, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminAuth } from '@/admin-auth/decorator';
import {
  BlogCommentResponseDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentsService } from '@/blog/blog-comments/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('admin/blogs/:blogId/comments')
@ApiTags('Blog Comments Admin')
@AdminAuth()
export class BlogCommentsAdminController {
  constructor(private readonly blogCommentsService: BlogCommentsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find active comments, with replies, of a blog of any status',
  })
  @ApiPaginationResponse(
    BlogCommentResponseDto,
    'Blog comments fetched successfully',
  )
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findAll(
    @UuidParam('blogId') blogId: string,
    @Query() dto: FindBlogCommentDto,
  ): Promise<ApiPaginationResponseDto<BlogCommentEntity>> {
    const { data, total } = await this.blogCommentsService.findAll(blogId, dto);

    return {
      success: true,
      message: 'Blog comments fetched successfully',
      data,
      total,
    };
  }

  @Delete(':blogCommentId')
  @ApiOperation({ summary: 'Delete any comment of the blog' })
  @ApiSuccessResponseNoData('Blog comment deleted successfully')
  @ApiNotFoundResponse({ description: 'Blog comment not found' })
  async delete(
    @UuidParam('blogId') blogId: string,
    @UuidParam('blogCommentId') blogCommentId: string,
  ): Promise<ApiResponseDto> {
    await this.blogCommentsService.delete(blogId, blogCommentId);

    return {
      success: true,
      message: 'Blog comment deleted successfully',
    };
  }
}
