import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { FindTagPublicDto, TagResponseDto } from '@/blog/tags/dto';
import { TagEntity } from '@/blog/tags/entity';
import { TagsService } from '@/blog/tags/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';

@Controller('tags')
@ApiTags('Tags Public')
export class TagsPublicController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  @ApiOperation({ summary: 'Find active tags based on filters' })
  @ApiPaginationResponse(TagResponseDto, 'Tags fetched successfully')
  async findAll(
    @Query() dto: FindTagPublicDto,
  ): Promise<ApiPaginationResponseDto<TagEntity>> {
    const { data, total } = await this.tagsService.findAllPublic(dto);

    return {
      success: true,
      message: 'Tags fetched successfully',
      data,
      total,
    };
  }
}
