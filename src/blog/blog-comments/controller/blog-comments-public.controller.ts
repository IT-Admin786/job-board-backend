import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import {
  BlogCommentDetailResponseDto,
  BlogCommentResponseDto,
  CreateBlogCommentDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentsService } from '@/blog/blog-comments/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('blogs/:blogId/comments')
@ApiTags('Blog Comments Public')
export class BlogCommentsPublicController {
  constructor(private readonly blogCommentsService: BlogCommentsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find approved comments, with replies, of a published blog',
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
    const { data, total } = await this.blogCommentsService.findAllPublic(
      blogId,
      dto,
    );

    return {
      success: true,
      message: 'Blog comments fetched successfully',
      data,
      total,
    };
  }

  @Post()
  @ApiOperation({
    summary:
      'Comment on, or reply to a comment of, a published blog. The comment ' +
      'stays pending until an admin approves it',
  })
  @ApiCreatedSuccessResponse(
    BlogCommentDetailResponseDto,
    'Blog comment submitted successfully and is pending moderation',
  )
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiBadRequestResponse({ description: 'Invalid parent comment' })
  async create(
    @UuidParam('blogId') blogId: string,
    @Body() dto: CreateBlogCommentDto,
  ): Promise<ApiResponseDto<BlogCommentEntity>> {
    const comment = await this.blogCommentsService.create(blogId, dto);

    return {
      success: true,
      message: 'Blog comment submitted successfully and is pending moderation',
      data: comment,
    };
  }
}
