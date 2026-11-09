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
  CertificationAreaTypeResponseDto,
  CreateCertificationAreaTypeDto,
  FindCertificationAreaTypeDto,
  UpdateCertificationAreaTypeDto,
} from '@/common/certification-area-types/dto';
import { CertificationAreaTypeEntity } from '@/common/certification-area-types/entity';
import { CertificationAreaTypesService } from '@/common/certification-area-types/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/certification-area-types')
@ApiTags('Certification Area Type (Completed)')
@StaffAuth()
export class CertificationAreaTypesController {
  constructor(
    private readonly certificationAreaTypesService: CertificationAreaTypesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find certification area types based on filters',
  })
  @ApiPaginationResponse(
    CertificationAreaTypeResponseDto,
    'Certification area types fetched successfully',
  )
  async findAll(
    @Query() dto: FindCertificationAreaTypeDto,
  ): Promise<ApiPaginationResponseDto<CertificationAreaTypeEntity>> {
    const { data, total } =
      await this.certificationAreaTypesService.findAll(dto);

    return {
      success: true,
      message: 'Certification area types fetched successfully',
      data,
      total,
    };
  }

  @Get(':certificationAreaTypeId')
  @ApiOperation({
    summary: 'Find certification area type based on certification area type id',
  })
  @ApiSuccessResponse(
    CertificationAreaTypeResponseDto,
    'Certification area type found successfully',
  )
  async findById(
    @UuidParam('certificationAreaTypeId') certificationAreaTypeId: string,
  ): Promise<ApiResponseDto<CertificationAreaTypeEntity>> {
    const certificationAreaType =
      await this.certificationAreaTypesService.findById(
        certificationAreaTypeId,
      );

    return {
      success: true,
      message: 'Certification area type found successfully',
      data: certificationAreaType,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new certification area type' })
  @ApiCreatedSuccessResponse(
    CertificationAreaTypeResponseDto,
    'Certification area type created successfully',
  )
  async create(
    @Body() dto: CreateCertificationAreaTypeDto,
  ): Promise<ApiResponseDto<CertificationAreaTypeEntity>> {
    const certificationAreaType =
      await this.certificationAreaTypesService.create(dto);

    return {
      success: true,
      message: 'Certification area type created successfully',
      data: certificationAreaType,
    };
  }

  @Put(':certificationAreaTypeId')
  @ApiOperation({ summary: 'Update certification area type data' })
  @ApiSuccessResponse(
    CertificationAreaTypeResponseDto,
    'Certification area type updated successfully',
  )
  async update(
    @UuidParam('certificationAreaTypeId') certificationAreaTypeId: string,
    @Body() dto: UpdateCertificationAreaTypeDto,
  ): Promise<ApiResponseDto<CertificationAreaTypeEntity>> {
    const certificationAreaType =
      await this.certificationAreaTypesService.update(
        certificationAreaTypeId,
        dto,
      );

    return {
      success: true,
      message: 'Certification area type updated successfully',
      data: certificationAreaType,
    };
  }

  @Delete(':certificationAreaTypeId')
  @ApiOperation({ summary: 'Delete certification area type data' })
  @ApiSuccessResponseNoData('Certification area type deleted successfully')
  async delete(
    @UuidParam('certificationAreaTypeId') certificationAreaTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.certificationAreaTypesService.delete(certificationAreaTypeId);

    return {
      success: true,
      message: 'Certification area type deleted successfully',
    };
  }

  @Patch(':certificationAreaTypeId/restore')
  @ApiOperation({ summary: 'Restore certification area type data' })
  @ApiSuccessResponseNoData('Certification area type restored successfully')
  async restore(
    @UuidParam('certificationAreaTypeId') certificationAreaTypeId: string,
  ): Promise<ApiResponseDto> {
    await this.certificationAreaTypesService.restore(certificationAreaTypeId);

    return {
      success: true,
      message: 'Certification area type restored successfully',
    };
  }
}
