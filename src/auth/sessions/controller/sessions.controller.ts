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
  CreateSessionDto,
  FindSessionDto,
  SessionResponseDto,
  UpdateSessionDto,
} from '@/auth/sessions/dto';
import { SessionsService } from '@/auth/sessions/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/sessions')
@ApiTags('Admin sessions')
@StaffAuth()
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiPaginationResponse(SessionResponseDto, 'Sessions found successfully')
  async findAll(
    @Query() dto: FindSessionDto,
  ): Promise<ApiPaginationResponseDto<SessionResponseDto>> {
    const { data, total } = await this.sessionsService.findAll(dto);

    return {
      success: true,
      message: 'Sessions found successfully',
      data,
      total,
    };
  }

  @Get(':sessionId')
  @ApiSuccessResponse(SessionResponseDto, 'Session found successfully')
  async findById(
    @UuidParam('sessionId') sessionId: string,
  ): Promise<ApiResponseDto<SessionResponseDto>> {
    const session = await this.sessionsService.findById(sessionId);

    return {
      success: true,
      message: 'Session found successfully',
      data: session,
    };
  }

  @Post()
  @ApiCreatedSuccessResponse(SessionResponseDto, 'Session created successfully')
  async create(
    @Body() dto: CreateSessionDto,
  ): Promise<ApiResponseDto<SessionResponseDto>> {
    const session = await this.sessionsService.create(dto);

    return {
      success: true,
      message: 'Session created successfully',
      data: session,
    };
  }

  @Put(':sessionId')
  @ApiSuccessResponse(SessionResponseDto, 'Session updated successfully')
  async update(
    @UuidParam('sessionId') sessionId: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<ApiResponseDto<SessionResponseDto>> {
    const session = await this.sessionsService.update(sessionId, dto);
    return {
      success: true,
      message: 'Session updated successfully',
      data: session,
    };
  }

  @Delete(':sessionId')
  @ApiSuccessResponseNoData('Session deleted successfully')
  async delete(
    @UuidParam('sessionId') sessionId: string,
  ): Promise<ApiResponseDto<SessionResponseDto>> {
    await this.sessionsService.delete(sessionId);

    return {
      success: true,
      message: 'Session deleted successfully',
    };
  }

  @Patch(':sessionId/restore')
  @ApiSuccessResponseNoData('Session restored successfully')
  async restore(
    @UuidParam('sessionId') sessionId: string,
  ): Promise<ApiResponseDto<SessionResponseDto>> {
    await this.sessionsService.restore(sessionId);

    return {
      success: true,
      message: 'Session restored successfully',
    };
  }
}
