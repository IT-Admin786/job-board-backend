import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminAuth } from '@/admin-auth/decorator';
import {
  AdminLoginDto,
  AdminLoginResponseDto,
  AdminMeResponseDto,
} from '@/admin-auth/dto';
import { AdminAuthService } from '@/admin-auth/service';
import { ApiSuccessResponse } from '@/shared/decorators';
import { ApiResponseDto } from '@/shared/dto';

@Controller('admin/auth')
@ApiTags('Admin Auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('login')
  @ApiOperation({
    summary: 'Log in as an admin and receive an admin JWT',
  })
  @ApiSuccessResponse(AdminLoginResponseDto, 'Logged in successfully')
  async login(
    @Body() adminLoginDto: AdminLoginDto,
  ): Promise<ApiResponseDto<AdminLoginResponseDto>> {
    const data = await this.adminAuthService.login(adminLoginDto);

    return {
      success: true,
      message: 'Logged in successfully',
      data,
    };
  }

  @Get('me')
  @AdminAuth()
  @ApiOperation({
    summary: 'Verify the current admin JWT',
  })
  @ApiSuccessResponse(AdminMeResponseDto, 'Admin verified successfully')
  me(): ApiResponseDto<AdminMeResponseDto> {
    return {
      success: true,
      message: 'Admin verified successfully',
      data: { authorized: true },
    };
  }
}
