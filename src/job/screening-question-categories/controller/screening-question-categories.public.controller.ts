import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  FindScreeningQuestionCategoryPublicDto,
  PublicScreeningQuestionCategoryResponseDto,
} from '@/job/screening-question-categories/dto';
import { ScreeningQuestionCategoriesService } from '@/job/screening-question-categories/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

// Employer-facing. Returns active categories only.
@Controller('screening-question-categories')
@ApiTags('Screening Question Categories Public')
@EmployerAuth()
export class ScreeningQuestionCategoriesPublicController {
  constructor(
    private readonly screeningQuestionCategoriesService: ScreeningQuestionCategoriesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find active screening question categories' })
  @ApiPaginationResponse(
    PublicScreeningQuestionCategoryResponseDto,
    'Screening question categories retrieved',
  )
  async findAll(
    @Query() dto: FindScreeningQuestionCategoryPublicDto,
  ): Promise<
    ApiPaginationResponseDto<PublicScreeningQuestionCategoryResponseDto>
  > {
    const { data, total } =
      await this.screeningQuestionCategoriesService.findAll(dto);

    return {
      success: true,
      message: 'Screening question categories retrieved',
      data,
      total,
    };
  }
}
