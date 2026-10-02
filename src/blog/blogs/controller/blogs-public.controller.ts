import { Controller, Get, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { BlogResponseDto, FindBlogPublicDto } from '@/blog/blogs/dto';
import { BlogsService } from '@/blog/blogs/service';
import { BlogWithCounts } from '@/blog/blogs/types';
import {
  ApiPaginationResponse,
  ApiSuccessResponse,
  SlugParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('blogs')
@ApiTags('Blogs Public')
export class BlogsPublicController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Find published blogs based on filters' })
  @ApiPaginationResponse(BlogResponseDto, 'Blogs fetched successfully')
  async findAll(
    @Query() dto: FindBlogPublicDto,
  ): Promise<ApiPaginationResponseDto<BlogWithCounts>> {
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
  @ApiSuccessResponse(BlogResponseDto, 'Blog found successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findBySlug(
    @SlugParam('slug') slug: string,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.findPublishedDetailBySlug(slug);

    return {
      success: true,
      message: 'Blog found successfully',
      data: blog,
    };
  }
}
