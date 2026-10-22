import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  BlogListItemResponseDto,
  BlogPublicDetailResponseDto,
  FindBlogPublicDto,
  JobCategoryCountResponseDto,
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
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('blogs')
@ApiTags('Blogs Public')
export class BlogsPublicController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Find published blogs based on filters' })
  @ApiPaginationResponse(
    BlogListItemResponseDto,
    'Blogs fetched successfully',
    { extraArrays: { jobCategoryCounts: JobCategoryCountResponseDto } },
  )
  async findAll(@Query() dto: FindBlogPublicDto): Promise<
    ApiPaginationResponseDto<BlogListItemResponseDto> & {
      jobCategoryCounts: JobCategoryCountResponseDto[];
    }
  > {
    const { data, total, jobCategoryCounts } =
      await this.blogsService.findAllPublic(dto);

    return {
      success: true,
      message: 'Blogs fetched successfully',
      data,
      total,
      jobCategoryCounts,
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
