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
  CertificationAreaResponseDto,
  CreateCertificationAreaDto,
  FindCertificationAreaDto,
  UpdateCertificationAreaDto,
} from '@/common/certification-areas/dto';
import { CertificationAreaEntity } from '@/common/certification-areas/entity';
import { CertificationAreasService } from '@/common/certification-areas/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/certification-areas')
@ApiTags('Certification Areas (Completed)')
@StaffAuth()
export class CertificationAreasController {
  constructor(
    private readonly certificationAreaService: CertificationAreasService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Find certification areas based on filters',
  })
  @ApiPaginationResponse(
    CertificationAreaResponseDto,
    'Certification areas fetched successfully',
  )
  async findAll(
    @Query() dto: FindCertificationAreaDto,
  ): Promise<ApiPaginationResponseDto<CertificationAreaEntity>> {
    const { data, total } = await this.certificationAreaService.findAll(dto);

    return {
      success: true,
      message: 'Certification areas fetched successfully',
      data,
      total,
    };
  }

  @Get(':certificationAreaId')
  @ApiOperation({
    summary: 'Find certification area based on certification area id',
  })
  @ApiSuccessResponse(
    CertificationAreaResponseDto,
    'Certification area found successfully',
  )
  async findById(
    @UuidParam('certificationAreaId') certificationAreaId: string,
  ): Promise<ApiResponseDto<CertificationAreaEntity>> {
    const certificationArea =
      await this.certificationAreaService.findById(certificationAreaId);

    return {
      success: true,
      message: 'Certification area found successfully',
      data: certificationArea,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new certification area' })
  @ApiCreatedSuccessResponse(
    CertificationAreaResponseDto,
    'Certification area created successfully',
  )
  async create(
    @Body() dto: CreateCertificationAreaDto,
  ): Promise<ApiResponseDto<CertificationAreaEntity>> {
    const certificationArea = await this.certificationAreaService.create(dto);

    return {
      success: true,
      message: 'Certification area created successfully',
      data: certificationArea,
    };
  }

  @Put(':certificationAreaId')
  @ApiOperation({ summary: 'Update certification area data' })
  @ApiSuccessResponse(
    CertificationAreaResponseDto,
    'Certification area updated successfully',
  )
  async update(
    @UuidParam('certificationAreaId') certificationAreaId: string,
    @Body() dto: UpdateCertificationAreaDto,
  ): Promise<ApiResponseDto<CertificationAreaEntity>> {
    const certificationArea = await this.certificationAreaService.update(
      certificationAreaId,
      dto,
    );

    return {
      success: true,
      message: 'Certification area updated successfully',
      data: certificationArea,
    };
  }

  @Delete(':certificationAreaId')
  @ApiOperation({ summary: 'Delete certification area data' })
  @ApiSuccessResponseNoData('Certification area deleted successfully')
  async delete(
    @UuidParam('certificationAreaId') certificationAreaId: string,
  ): Promise<ApiResponseDto> {
    await this.certificationAreaService.delete(certificationAreaId);

    return {
      success: true,
      message: 'Certification area deleted successfully',
    };
  }

  @Patch(':certificationAreaId/restore')
  @ApiOperation({ summary: 'Restore certification area data' })
  @ApiSuccessResponseNoData('Certification area restored successfully')
  async restore(
    @UuidParam('certificationAreaId') certificationAreaId: string,
  ): Promise<ApiResponseDto> {
    await this.certificationAreaService.restore(certificationAreaId);

    return {
      success: true,
      message: 'Certification area restored successfully',
    };
  }
}
