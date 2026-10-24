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
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { StaffEntity } from '@/auth/staffs/entity';
import {
  BlogDetailResponseDto,
  BlogResponseDto,
  CreateBlogDto,
  FindBlogDto,
  JobCategoryCountResponseDto,
  UpdateBlogDto,
} from '@/blog/blogs/dto';
import { BlogsService } from '@/blog/blogs/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UploadedFile,
  UploadFile,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import {
  CurrentStaff,
  StaffAuth,
} from '@/shared/modules/authentication/decorator';

const FEATURED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Controller('admin/blogs')
@ApiTags('Blogs Admin')
@StaffAuth()
export class BlogsAdminController {
  constructor(private readonly blogsService: BlogsService) {}

  @Get()
  @ApiOperation({ summary: 'Find blogs of any status based on filters' })
  @ApiPaginationResponse(BlogResponseDto, 'Blogs fetched successfully', {
    extraArrays: { jobCategoryCounts: JobCategoryCountResponseDto },
  })
  async findAll(@Query() dto: FindBlogDto): Promise<
    ApiPaginationResponseDto<BlogResponseDto> & {
      jobCategoryCounts: JobCategoryCountResponseDto[];
    }
  > {
    const { data, total, jobCategoryCounts } =
      await this.blogsService.findAll(dto);

    return {
      success: true,
      message: 'Blogs fetched successfully',
      data,
      total,
      jobCategoryCounts,
    };
  }

  @Get(':blogId')
  @ApiOperation({ summary: 'Find blog of any status based on blog id' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog found successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findById(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.findDetailById(blogId, true);

    return {
      success: true,
      message: 'Blog found successfully',
      data: blog,
    };
  }

  @Post()
  @ApiOperation({
    summary: 'Create new blog authored by the authenticated admin',
  })
  @ApiCreatedSuccessResponse(BlogDetailResponseDto, 'Blog created successfully')
  @ApiConflictResponse({ description: 'Blog with same slug already exists' })
  @ApiBadRequestResponse({
    description: 'Media not found or not usable in the requested role',
  })
  @UploadFile('featuredImage', { bodyDto: BlogDetailResponseDto })
  async create(
    @CurrentStaff() admin: StaffEntity,
    @Body() dto: CreateBlogDto,
    @UploadedFile({
      mimeTypes: FEATURED_IMAGE_MIME_TYPES,
      fileIsRequired: false,
    })
    featuredImage?: Express.Multer.File,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.create(
      admin.staffId,
      dto,
      featuredImage,
    );

    return {
      success: true,
      message: 'Blog created successfully',
      data: blog,
    };
  }

  @Put(':blogId')
  @ApiOperation({ summary: 'Update blog data' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog updated successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog with same slug already exists' })
  @ApiBadRequestResponse({
    description: 'Media not found or not usable in the requested role',
  })
  @UploadFile('featuredImage', { bodyDto: UpdateBlogDto })
  async update(
    @UuidParam('blogId') blogId: string,
    @Body() dto: UpdateBlogDto,
    @UploadedFile({
      mimeTypes: FEATURED_IMAGE_MIME_TYPES,
      fileIsRequired: false,
    })
    featuredImage?: Express.Multer.File,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.update(blogId, dto, featuredImage);

    return {
      success: true,
      message: 'Blog updated successfully',
      data: blog,
    };
  }

  @Patch(':blogId/publish')
  @ApiOperation({ summary: 'Publish the blog' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog published successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog is already published' })
  async publish(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.publish(blogId);

    return {
      success: true,
      message: 'Blog published successfully',
      data: blog,
    };
  }

  @Patch(':blogId/archive')
  @ApiOperation({ summary: 'Archive the blog' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog archived successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiConflictResponse({ description: 'Blog is already archived' })
  async archive(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.archive(blogId);

    return {
      success: true,
      message: 'Blog archived successfully',
      data: blog,
    };
  }

  @Patch(':blogId/unarchive')
  @ApiOperation({ summary: 'Unarchive the blog, moving it back to draft' })
  @ApiSuccessResponse(BlogDetailResponseDto, 'Blog unarchived successfully')
  @ApiNotFoundResponse({ description: 'Blog not found' })
  @ApiBadRequestResponse({ description: 'Blog is not archived' })
  async unarchive(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<BlogDetailResponseDto>> {
    const blog = await this.blogsService.unarchive(blogId);

    return {
      success: true,
      message: 'Blog unarchived successfully',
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
