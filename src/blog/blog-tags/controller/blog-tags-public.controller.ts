import { Controller, Get } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { BlogTagsService } from '@/blog/blog-tags/service';
import { TagResponseDto } from '@/blog/tags/dto';
import { TagEntity } from '@/blog/tags/entity';
import { ApiSuccessArrayResponse, UuidParam } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('blogs/:blogId/tags')
@ApiTags('Blog Tags Public')
export class BlogTagsPublicController {
  constructor(private readonly blogTagsService: BlogTagsService) {}

  @Get()
  @ApiOperation({ summary: 'Find active tags of a published blog' })
  @ApiSuccessArrayResponse(TagResponseDto)
  @ApiNotFoundResponse({ description: 'Blog not found' })
  async findAll(
    @UuidParam('blogId') blogId: string,
  ): Promise<ApiResponseDto<TagEntity[]>> {
    const tags = await this.blogTagsService.findAllPublic(blogId);

    return {
      success: true,
      message: 'Blog tags fetched successfully',
      data: tags,
    };
  }
}
