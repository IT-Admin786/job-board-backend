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
  BenefitResponseDto,
  CreateBenefitDto,
  FindBenefitDto,
  UpdateBenefitDto,
} from '@/job/benefits/dto';
import { BenefitEntity } from '@/job/benefits/entity';
import { BenefitsService } from '@/job/benefits/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/benefits')
@ApiTags('Benefits')
@StaffAuth()
export class BenefitsController {
  constructor(private readonly benefitsService: BenefitsService) {}

  @Get()
  @ApiOperation({
    summary: 'Find benefits based on filters',
  })
  @ApiPaginationResponse(BenefitResponseDto, 'Benefits fetched successfully')
  async findAll(
    @Query() dto: FindBenefitDto,
  ): Promise<ApiPaginationResponseDto<BenefitEntity>> {
    const { data, total } = await this.benefitsService.findAll(dto);

    return {
      success: true,
      message: 'Benefits fetched successfully',
      data,
      total,
    };
  }

  @Get(':benefitId')
  @ApiOperation({ summary: 'Find benefit based on benefit id' })
  @ApiSuccessResponse(BenefitResponseDto, 'Benefit found successfully')
  async findById(
    @UuidParam('benefitId') benefitId: string,
  ): Promise<ApiResponseDto<BenefitEntity>> {
    const benefit = await this.benefitsService.findById(benefitId);

    return {
      success: true,
      message: 'Benefit found successfully',
      data: benefit,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new benefit' })
  @ApiCreatedSuccessResponse(BenefitResponseDto, 'Benefit created successfully')
  async create(
    @Body() dto: CreateBenefitDto,
  ): Promise<ApiResponseDto<BenefitEntity>> {
    const benefit = await this.benefitsService.create(dto);

    return {
      success: true,
      message: 'Benefit created successfully',
      data: benefit,
    };
  }

  @Put(':benefitId')
  @ApiOperation({ summary: 'Update benefit data' })
  @ApiSuccessResponse(BenefitResponseDto, 'Benefit updated successfully')
  async update(
    @UuidParam('benefitId') benefitId: string,
    @Body() dto: UpdateBenefitDto,
  ): Promise<ApiResponseDto<BenefitEntity>> {
    const benefit = await this.benefitsService.update(benefitId, dto);

    return {
      success: true,
      message: 'Benefit updated successfully',
      data: benefit,
    };
  }

  @Delete(':benefitId')
  @ApiOperation({ summary: 'Delete benefit data' })
  @ApiSuccessResponseNoData('Benefit deleted successfully')
  async delete(
    @UuidParam('benefitId') benefitId: string,
  ): Promise<ApiResponseDto> {
    await this.benefitsService.delete(benefitId);

    return {
      success: true,
      message: 'Benefit deleted successfully',
    };
  }

  @Patch(':benefitId/restore')
  @ApiOperation({ summary: 'Restore benefit data' })
  @ApiSuccessResponseNoData('Benefit restored successfully')
  async restore(
    @UuidParam('benefitId') benefitId: string,
  ): Promise<ApiResponseDto> {
    await this.benefitsService.restore(benefitId);

    return {
      success: true,
      message: 'Benefit restored successfully',
    };
  }
}
