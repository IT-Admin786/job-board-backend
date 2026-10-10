import { Controller, Delete, Get, Patch, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  BlogCommentAdminResponseDto,
  FindBlogCommentAdminDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentsService } from '@/blog/blog-comments/service';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/blogs/:blogId/comments')
@ApiTags('Blog Comments Admin')
@StaffAuth()
export class BlogCommentsAdminController {
  constructor(private readonly blogCommentsService: BlogCommentsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find comments of any status, with replies, of a blog',
  })
  @ApiPaginationResponse(
    BlogCommentAdminResponseDto,
    'Blog comments fetched successfully',
  )
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findAll(
    @UuidParam('blogId') blogId: string,
    @Query() dto: FindBlogCommentAdminDto,
  ): Promise<ApiPaginationResponseDto<BlogCommentEntity>> {
    const { data, total } = await this.blogCommentsService.findAll(blogId, dto);

    return {
      success: true,
      message: 'Blog comments fetched successfully',
      data,
      total,
    };
  }

  @Get(':blogCommentId')
  @ApiOperation({ summary: 'Find comment of any status, with its replies' })
  @ApiSuccessResponse(
    BlogCommentAdminResponseDto,
    'Blog comment found successfully',
  )
  @ApiNotFoundResponse({ description: 'Blog comment not found' })
  async findById(
    @UuidParam('blogId') blogId: string,
    @UuidParam('blogCommentId') blogCommentId: string,
  ): Promise<ApiResponseDto<BlogCommentEntity>> {
    const comment = await this.blogCommentsService.findDetailById(
      blogId,
      blogCommentId,
    );

    return {
      success: true,
      message: 'Blog comment found successfully',
      data: comment,
    };
  }

  @Patch(':blogCommentId/approve')
  @ApiOperation({ summary: 'Approve a pending comment' })
  @ApiSuccessResponse(
    BlogCommentAdminResponseDto,
    'Blog comment approved successfully',
  )
  @ApiNotFoundResponse({ description: 'Blog comment not found' })
  @ApiConflictResponse({ description: 'Blog comment is not pending' })
  async approve(
    @UuidParam('blogId') blogId: string,
    @UuidParam('blogCommentId') blogCommentId: string,
  ): Promise<ApiResponseDto<BlogCommentEntity>> {
    const comment = await this.blogCommentsService.approve(
      blogId,
      blogCommentId,
    );

    return {
      success: true,
      message: 'Blog comment approved successfully',
      data: comment,
    };
  }

  @Patch(':blogCommentId/reject')
  @ApiOperation({ summary: 'Reject a pending comment' })
  @ApiSuccessResponse(
    BlogCommentAdminResponseDto,
    'Blog comment rejected successfully',
  )
  @ApiNotFoundResponse({ description: 'Blog comment not found' })
  @ApiConflictResponse({ description: 'Blog comment is not pending' })
  async reject(
    @UuidParam('blogId') blogId: string,
    @UuidParam('blogCommentId') blogCommentId: string,
  ): Promise<ApiResponseDto<BlogCommentEntity>> {
    const comment = await this.blogCommentsService.reject(
      blogId,
      blogCommentId,
    );

    return {
      success: true,
      message: 'Blog comment rejected successfully',
      data: comment,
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
