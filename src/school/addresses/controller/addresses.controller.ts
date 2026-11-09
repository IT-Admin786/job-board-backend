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
  AddressResponseDto,
  CreateAddressDto,
  FindAddressDto,
  UpdateAddressDto,
} from '@/school/addresses/dto';
import { AddressEntity } from '@/school/addresses/entity';
import { AddressesService } from '@/school/addresses/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/addresses')
@ApiTags('Addresses (Completed)')
@StaffAuth()
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find address based on filters',
  })
  @ApiPaginationResponse(AddressResponseDto, 'Addresses fetched successfully')
  async findAll(
    @Query() dto: FindAddressDto,
  ): Promise<ApiPaginationResponseDto<AddressEntity>> {
    const { data, total } = await this.addressesService.findAll(dto);

    return {
      success: true,
      message: 'Addresses fetched successfully',
      data,
      total,
    };
  }

  @Get(':addressId')
  @ApiOperation({
    summary: 'Find address based on district address id',
  })
  @ApiSuccessResponse(AddressResponseDto, 'Address found successfully')
  async findById(
    @UuidParam('addressId') addressId: string,
  ): Promise<ApiResponseDto<AddressEntity>> {
    const address = await this.addressesService.findById(addressId);

    return {
      success: true,
      message: 'Address found successfully',
      data: address,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new address' })
  @ApiCreatedSuccessResponse(AddressResponseDto, 'Address created successfully')
  async create(
    @Body() dto: CreateAddressDto,
  ): Promise<ApiResponseDto<AddressEntity>> {
    const address = await this.addressesService.create(dto);

    return {
      success: true,
      message: 'Address created successfully',
      data: address,
    };
  }

  @Put(':addressId')
  @ApiOperation({ summary: 'Update address data' })
  @ApiSuccessResponse(AddressResponseDto, 'Address updated successfully')
  async update(
    @UuidParam('addressId') addressId: string,
    @Body() dto: UpdateAddressDto,
  ): Promise<ApiResponseDto<AddressEntity>> {
    const address = await this.addressesService.update(addressId, dto);

    return {
      success: true,
      message: 'Address updated successfully',
      data: address,
    };
  }

  @Delete(':addressId')
  @ApiOperation({ summary: 'Delete address data' })
  @ApiSuccessResponseNoData('Address deleted successfully')
  async delete(
    @UuidParam('addressId') addressId: string,
  ): Promise<ApiResponseDto> {
    await this.addressesService.delete(addressId);

    return {
      success: true,
      message: 'Address deleted successfully',
    };
  }

  @Patch(':addressId/restore')
  @ApiOperation({ summary: 'Restore address data' })
  @ApiSuccessResponseNoData('Address restored successfully')
  async restore(
    @UuidParam('addressId') addressId: string,
  ): Promise<ApiResponseDto> {
    await this.addressesService.restore(addressId);

    return {
      success: true,
      message: 'Address restored successfully',
    };
  }
}
