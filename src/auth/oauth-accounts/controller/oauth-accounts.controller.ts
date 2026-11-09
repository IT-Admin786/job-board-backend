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
import { ApiTags } from '@nestjs/swagger';

import {
  CreateOauthAccountDto,
  FindOauthAccountDto,
  OauthAccountResponseDto,
  UpdateOauthAccountDto,
} from '@/auth/oauth-accounts/dto';
import { OauthAccountsService } from '@/auth/oauth-accounts/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/oauth-accounts')
@ApiTags('Admin oauth accounts')
@StaffAuth()
export class OauthAccountsController {
  constructor(private readonly oauthAccountsService: OauthAccountsService) {}

  @Get()
  @ApiPaginationResponse(
    OauthAccountResponseDto,
    'Oauth accounts found successfully',
  )
  async findAll(
    @Query() dto: FindOauthAccountDto,
  ): Promise<ApiPaginationResponseDto<OauthAccountResponseDto>> {
    const { data, total } = await this.oauthAccountsService.findAll(dto);

    return {
      success: true,
      message: 'Oauth accounts found successfully',
      data,
      total,
    };
  }

  @Get(':oauthAccountId')
  @ApiSuccessResponse(
    OauthAccountResponseDto,
    'Oauth account found successfully',
  )
  async findById(
    @UuidParam('oauthAccountId') oauthAccountId: string,
  ): Promise<ApiResponseDto<OauthAccountResponseDto>> {
    const oauthAccount =
      await this.oauthAccountsService.findById(oauthAccountId);

    return {
      success: true,
      message: 'Oauth account found successfully',
      data: oauthAccount,
    };
  }

  @Post()
  @ApiCreatedSuccessResponse(
    OauthAccountResponseDto,
    'Oauth account created successfully',
  )
  async create(
    @Body() dto: CreateOauthAccountDto,
  ): Promise<ApiResponseDto<OauthAccountResponseDto>> {
    const oauthAccount = await this.oauthAccountsService.create(dto);

    return {
      success: true,
      message: 'Oauth account created successfully',
      data: oauthAccount,
    };
  }

  @Put(':oauthAccountId')
  @ApiSuccessResponse(
    OauthAccountResponseDto,
    'Oauth account updated successfully',
  )
  async update(
    @UuidParam('oauthAccountId') oauthAccountId: string,
    @Body() dto: UpdateOauthAccountDto,
  ): Promise<ApiResponseDto<OauthAccountResponseDto>> {
    const oauthAccount = await this.oauthAccountsService.update(
      oauthAccountId,
      dto,
    );
    return {
      success: true,
      message: 'Oauth account updated successfully',
      data: oauthAccount,
    };
  }

  @Delete(':oauthAccountId')
  @ApiSuccessResponseNoData('Oauth account deleted successfully')
  async delete(
    @UuidParam('oauthAccountId') oauthAccountId: string,
  ): Promise<ApiResponseDto<OauthAccountResponseDto>> {
    await this.oauthAccountsService.delete(oauthAccountId);

    return {
      success: true,
      message: 'Oauth account deleted successfully',
    };
  }

  @Patch(':oauthAccountId/restore')
  @ApiSuccessResponseNoData('Oauth account restored successfully')
  async restore(
    @UuidParam('oauthAccountId') oauthAccountId: string,
  ): Promise<ApiResponseDto<OauthAccountResponseDto>> {
    await this.oauthAccountsService.restore(oauthAccountId);

    return {
      success: true,
      message: 'Oauth account restored successfully',
    };
  }
}
