import { Controller, Get, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  BlogDetailResponseDto,
  BlogResponseDto,
  FindBlogPublicDto,
} from '@/blog/blogs/dto';
import { BlogEntity } from '@/blog/blogs/entity';
import { BlogsService } from '@/blog/blogs/service';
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
  ): Promise<ApiPaginationResponseDto<BlogEntity>> {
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
}
