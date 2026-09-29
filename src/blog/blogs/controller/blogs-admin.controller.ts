import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AdminAuth, CurrentAdmin } from '@/admin-auth/decorator';
import { StaffEntity } from '@/auth/staffs/entity';
import {
  BlogResponseDto,
  CreateBlogDto,
  FindBlogDto,
  UpdateBlogDto,
} from '@/blog/blogs/dto';
import { BlogsService } from '@/blog/blogs/service';
import { BlogWithCounts } from '@/blog/blogs/types';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';

@Controller('admin/blogs')
@ApiTags('Blogs Admin')
@AdminAuth()
export class BlogsAdminController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Find blogs of any status based on filters' })
  @ApiPaginationResponse(BlogResponseDto, 'Blogs fetched successfully')
  async findAll(
    @Query() dto: FindBlogDto,
  ): Promise<ApiPaginationResponseDto<BlogWithCounts>> {
    const { data, total } = await this.blogsService.findAll(dto);

    return {
      success: true,
      message: 'Blogs fetched successfully',
      data,
      total,
    };
  }

  @Get(':blogId')
  @ApiOperation({ summary: 'Find blog of any status based on blog id' })
  @ApiSuccessResponse(BlogResponseDto, 'Blog found successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findById(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.findDetailById(blogId);

    return {
      success: true,
      message: 'Blog found successfully',
      data: blog,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Create new draft blog authored by the authenticated admin',
  })
  @ApiCreatedSuccessResponse(BlogResponseDto, 'Blog created successfully')
  @ApiConflictResponse({ description: 'Blog with same slug already exists' })
  async create(
    @CurrentAdmin() admin: StaffEntity,
    @Body() dto: CreateBlogDto,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.create(admin.staffId, dto);

    return {
      success: true,
      message: 'Blog created successfully',
      data: blog,
    };
  }

  @Put(':blogId')
  @ApiOperation({ summary: 'Update blog data' })
  @ApiSuccessResponse(BlogResponseDto, 'Blog updated successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog with same slug already exists' })
  async update(
    @UuidParam('blogId') blogId: string,
    @Body() dto: UpdateBlogDto,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.update(blogId, dto);

    return {
      success: true,
      message: 'Blog updated successfully',
      data: blog,
    };
  }

  @Patch(':blogId/publish')
  @ApiOperation({ summary: 'Publish the blog' })
  @ApiSuccessResponse(BlogResponseDto, 'Blog published successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog is already published' })
  async publish(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.publish(blogId);

    return {
      success: true,
      message: 'Blog published successfully',
      data: blog,
    };
  }

  @Patch(':blogId/archive')
  @ApiOperation({ summary: 'Archive the blog' })
  @ApiSuccessResponse(BlogResponseDto, 'Blog archived successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog is already archived' })
  async archive(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogWithCounts>> {
    const blog = await this.blogsService.archive(blogId);

    return {
      success: true,
      message: 'Blog archived successfully',
      data: blog,
    };
  }

  @Delete(':blogId')
  @ApiOperation({ summary: 'Delete blog data' })
  @ApiSuccessResponseNoData('Blog deleted successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async delete(@UuidParam('blogId') blogId: string): Promise<ApiResponseDto> {
    await this.blogsService.delete(blogId);

    return {
      success: true,
      message: 'Blog deleted successfully',
    };
  }

  @Patch(':blogId/restore')
  @ApiOperation({ summary: 'Restore blog data' })
  @ApiSuccessResponseNoData('Blog restored successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog with same slug already exists' })
  async restore(@UuidParam('blogId') blogId: string): Promise<ApiResponseDto> {
    await this.blogsService.restore(blogId);

    return {
      success: true,
      message: 'Blog restored successfully',
    };
  }
}
