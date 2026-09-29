import { Controller, Get, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  BlogCommentResponseDto,
  FindBlogCommentDto,
} from '@/blog/blog-comments/dto';
import { BlogCommentEntity } from '@/blog/blog-comments/entity';
import { BlogCommentsService } from '@/blog/blog-comments/service';
import { ApiPaginationResponse, UuidParam } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';

@Controller('blogs/:blogId/comments')
@ApiTags('Blog Comments Public')
export class BlogCommentsPublicController {
  constructor(private readonly blogCommentsService: BlogCommentsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find active comments, with replies, of a published blog',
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
}
