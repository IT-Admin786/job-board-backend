import { Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';

import {
  BlogCategoryCountResponseDto,
  BlogDetailResponseDto,
  BlogListItemResponseDto,
  FindBlogPublicDto,
} from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogsService } from '@/blog/blogs/service';
import { BlogListResponse } from '@/blog/blogs/types';
import {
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
  @ApiExtraModels(
    ApiPaginationResponseDto,
    BlogListItemResponseDto,
    BlogCategoryCountResponseDto,
  )
  @ApiOkResponse({
    description: 'Blogs fetched successfully',
    schema: {
      allOf: [
        { $ref: getSchemaPath(ApiPaginationResponseDto) },
        {
          properties: {
            data: {
              type: 'array',
              items: { $ref: getSchemaPath(BlogListItemResponseDto) },
            },
            categoryCounts: {
              type: 'array',
              items: { $ref: getSchemaPath(BlogCategoryCountResponseDto) },
            },
          },
        },
      ],
    },
  })
  async findAll(@Query() dto: FindBlogPublicDto): Promise<BlogListResponse> {
    const { data, total, categoryCounts } =
      await this.blogsService.findAllPublic(dto);

    return {
      success: true,
      message: 'Blogs fetched successfully',
      data,
      total,
      categoryCounts,
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Find published blog based on blog slug' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog found successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findBySlug(
    @SlugParam('slug') slug: string,
  ): Promise<ApiResponseDto<BlogEntity>> {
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
