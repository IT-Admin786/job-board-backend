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
  CreateVerificationTokenDto,
  FindVerificationTokenDto,
  UpdateVerificationTokenDto,
  VerificationTokenResponseDto,
} from '@/auth/verification-tokens/dto';
import { VerificationTokensService } from '@/auth/verification-tokens/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/verification-tokens')
@ApiTags('Admin verification tokens')
@StaffAuth()
export class VerificationTokensController {
  constructor(
    private readonly verificationTokensService: VerificationTokensService,
  ) {}

  @Get()
  @ApiPaginationResponse(
    VerificationTokenResponseDto,
    'Verification tokens found successfully',
  )
  async findAll(
    @Query() dto: FindVerificationTokenDto,
  ): Promise<ApiPaginationResponseDto<VerificationTokenResponseDto>> {
    const { data, total } = await this.verificationTokensService.findAll(dto);

    return {
      success: true,
      message: 'Verification tokens found successfully',
      data,
      total,
    };
  }

  @Get(':verificationTokenId')
  @ApiSuccessResponse(
    VerificationTokenResponseDto,
    'Verification token found successfully',
  )
  async findById(
    @UuidParam('verificationTokenId') verificationTokenId: string,
  ): Promise<ApiResponseDto<VerificationTokenResponseDto>> {
    const verificationToken =
      await this.verificationTokensService.findById(verificationTokenId);

    return {
      success: true,
      message: 'Verification token found successfully',
      data: verificationToken,
    };
  }

  @Post()
  @ApiCreatedSuccessResponse(
    VerificationTokenResponseDto,
    'Verification token created successfully',
  )
  async create(
    @Body() dto: CreateVerificationTokenDto,
  ): Promise<ApiResponseDto<VerificationTokenResponseDto>> {
    const verificationToken = await this.verificationTokensService.create(dto);

    return {
      success: true,
      message: 'Verification token created successfully',
      data: verificationToken,
    };
  }

  @Put(':verificationTokenId')
  @ApiSuccessResponse(
    VerificationTokenResponseDto,
    'Verification token updated successfully',
  )
  async update(
    @UuidParam('verificationTokenId') verificationTokenId: string,
    @Body() dto: UpdateVerificationTokenDto,
  ): Promise<ApiResponseDto<VerificationTokenResponseDto>> {
    const verificationToken = await this.verificationTokensService.update(
      verificationTokenId,
      dto,
    );

    return {
      success: true,
      message: 'Verification token updated successfully',
      data: verificationToken,
    };
  }

  @Delete(':verificationTokenId')
  @ApiSuccessResponseNoData('Verification token deleted successfully')
  async delete(
    @UuidParam('verificationTokenId') verificationTokenId: string,
  ): Promise<ApiResponseDto<VerificationTokenResponseDto>> {
    await this.verificationTokensService.delete(verificationTokenId);

    return {
      success: true,
      message: 'Verification token deleted successfully',
    };
  }

  @Patch(':verificationTokenId/restore')
  @ApiSuccessResponseNoData('Verification token restored successfully')
  async restore(
    @UuidParam('verificationTokenId') verificationTokenId: string,
  ): Promise<ApiResponseDto<VerificationTokenResponseDto>> {
    await this.verificationTokensService.restore(verificationTokenId);

    return {
      success: true,
      message: 'Verification token restored successfully',
    };
  }
}
