import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { DistrictResponseDto, FindDistrictDto } from '@/school/districts/dto';
import { DistrictEntity } from '@/school/districts/entity';
import { DistrictsService } from '@/school/districts/service';
import { ApiPaginationResponse } from '@/shared/decorators';
import { ApiPaginationResponseDto } from '@/shared/dto';
import { EmployerAuth } from '@/shared/modules/authentication/decorator';

@Controller('employer/districts')
@ApiTags('Districts Employer Dashboard')
@EmployerAuth()
export class DistrictsEmployerController {
  constructor(private readonly districtsService: DistrictsService) {}

  @Get()
  @ApiOperation({
    summary: 'Search districts, for an employer adding a school for a job',
  })
  @ApiPaginationResponse(DistrictResponseDto, 'Districts fetched successfully')
  async findAll(
    @Query() dto: FindDistrictDto,
  ): Promise<ApiPaginationResponseDto<DistrictEntity>> {
    const { data, total } = await this.districtsService.findAll(dto);

    return {
      success: true,
      message: 'Districts fetched successfully',
      data,
      total,
    };
  }
}
