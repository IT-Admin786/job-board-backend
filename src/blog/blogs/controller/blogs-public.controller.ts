import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  BlogListResponseDto,
  BlogPublicDetailResponseDto,
  FindBlogPublicDto,
} from '@/blog/blogs/dto';
import { BlogsService } from '@/blog/blogs/service';
import { BlogListItem } from '@/blog/blogs/types';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  SlugParam,
  UuidParam,
} from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('blogs')
@ApiTags('Blogs Public')
export class BlogsPublicController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Find published blogs based on filters' })
  @ApiPaginationResponse(BlogListResponseDto, 'Blogs fetched successfully', {
    isArray: false,
  })
  async findAll(
    @Query() dto: FindBlogPublicDto,
  ): Promise<ApiResponseDto<BlogListResponseDto> & { total: number }> {
    const { data, total } = await this.blogsService.findAllPublic(dto);

    return {
      success: true,
      message: 'Blogs fetched successfully',
      data,
      total,
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Find published blog based on blog slug' })
  @ApiSuccessResponse(BlogPublicDetailResponseDto, 'Blog found successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findBySlug(
    @SlugParam('slug') slug: string,
  ): Promise<ApiResponseDto<BlogListItem>> {
    const blog = await this.blogsService.findPublishedDetailBySlug(slug);

    return {
      success: true,
      message: 'Blog found successfully',
      data: blog,
    };
  }

  @Post(':blogId/like')
  @ApiOperation({ summary: 'Like a published blog' })
  @ApiSuccessResponseNoData('Blog liked successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async like(@UuidParam('blogId') blogId: string): Promise<ApiResponseDto> {
    await this.blogsService.like(blogId);

    return {
      success: true,
      message: 'Blog liked successfully',
    };
  }

  @Post(':blogId/unlike')
  @ApiOperation({ summary: 'Remove a like from a blog' })
  @ApiSuccessResponseNoData('Blog unliked successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async unlike(@UuidParam('blogId') blogId: string): Promise<ApiResponseDto> {
    await this.blogsService.unlike(blogId);

    return {
      success: true,
      message: 'Blog unliked successfully',
    };
  }
}
