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
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  CreateScreeningQuestionCategoryDto,
  FindScreeningQuestionCategoryDto,
  ScreeningQuestionCategoryResponseDto,
  UpdateScreeningQuestionCategoryDto,
} from '@/job/screening-question-categories/dto';
import { ScreeningQuestionCategoriesService } from '@/job/screening-question-categories/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/screening-question-categories')
@ApiTags('Screening Question Categories Admin')
@StaffAuth()
export class ScreeningQuestionCategoriesAdminController {
  constructor(
    private readonly screeningQuestionCategoriesService: ScreeningQuestionCategoriesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Find screening question categories by filters' })
  @ApiPaginationResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question categories retrieved',
  )
  async findAll(
    @Query() dto: FindScreeningQuestionCategoryDto,
  ): Promise<ApiPaginationResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const { data, total } =
      await this.screeningQuestionCategoriesService.findAll(dto);

    return {
      success: true,
      message: 'Screening question categories retrieved',
      data,
      total,
    };
  }

  @Get(':screeningQuestionCategoryId')
  @ApiOperation({ summary: 'Find a screening question category by id' })
  @ApiSuccessResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question category retrieved',
  )
  async findOneById(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoriesService.findById(
        screeningQuestionCategoryId,
      );

    return {
      success: true,
      message: 'Screening question category retrieved',
      data: screeningQuestionCategory,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a screening question category' })
  @ApiCreatedSuccessResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question category created',
  )
  async create(
    @Body() dto: CreateScreeningQuestionCategoryDto,
  ): Promise<ApiResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoriesService.create(dto);

    return {
      success: true,
      message: 'Screening question category created',
      data: screeningQuestionCategory,
    };
  }

  @Put(':screeningQuestionCategoryId')
  @ApiOperation({ summary: 'Update a screening question category' })
  @ApiSuccessResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question category updated',
  )
  async update(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
    @Body() dto: UpdateScreeningQuestionCategoryDto,
  ): Promise<ApiResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoriesService.update(
        screeningQuestionCategoryId,
        dto,
      );

    return {
      success: true,
      message: 'Screening question category updated',
      data: screeningQuestionCategory,
    };
  }

  @Patch(':screeningQuestionCategoryId/activate')
  @ApiOperation({ summary: 'Activate a screening question category' })
  @ApiSuccessResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question category activated',
  )
  async activate(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoriesService.activate(
        screeningQuestionCategoryId,
      );

    return {
      success: true,
      message: 'Screening question category activated',
      data: screeningQuestionCategory,
    };
  }

  @Patch(':screeningQuestionCategoryId/deactivate')
  @ApiOperation({ summary: 'Deactivate a screening question category' })
  @ApiSuccessResponse(
    ScreeningQuestionCategoryResponseDto,
    'Screening question category deactivated',
  )
  async deactivate(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
  ): Promise<ApiResponseDto<ScreeningQuestionCategoryResponseDto>> {
    const screeningQuestionCategory =
      await this.screeningQuestionCategoriesService.deactivate(
        screeningQuestionCategoryId,
      );

    return {
      success: true,
      message: 'Screening question category deactivated',
      data: screeningQuestionCategory,
    };
  }

  @Delete(':screeningQuestionCategoryId')
  @ApiOperation({ summary: 'Delete a screening question category' })
  @ApiSuccessResponseNoData('Screening question category deleted')
  async remove(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionCategoriesService.delete(
      screeningQuestionCategoryId,
    );

    return {
      success: true,
      message: 'Screening question category deleted',
    };
  }

  @Patch(':screeningQuestionCategoryId/restore')
  @ApiOperation({ summary: 'Restore a deleted screening question category' })
  @ApiSuccessResponseNoData('Screening question category restored')
  async restore(
    @UuidParam('screeningQuestionCategoryId')
    screeningQuestionCategoryId: string,
  ): Promise<ApiResponseDto> {
    await this.screeningQuestionCategoriesService.restore(
      screeningQuestionCategoryId,
    );

    return {
      success: true,
      message: 'Screening question category restored',
    };
  }
}
