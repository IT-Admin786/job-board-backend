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
  CreateEmailDto,
  DeleteManyEmailsDto,
  EmailResponseDto,
  FindEmailDto,
  UpdateEmailDto,
  UpsertManyEmailsDto,
} from '@/auth/emails/dto';
import { EmailsService } from '@/auth/emails/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/emails')
@ApiTags('Admin Emails')
@StaffAuth()
export class EmailsAdminController {
  constructor(private readonly emailsService: EmailsService) {}

  @Get()
  @ApiPaginationResponse(EmailResponseDto, 'Emails found successfully')
  async findAll(
    @Query() dto: FindEmailDto,
  ): Promise<ApiPaginationResponseDto<EmailResponseDto>> {
    const { data, total } = await this.emailsService.findAll(dto);

    return {
      success: true,
      message: 'Emails found successfully',
      data,
      total,
    };
  }

  @Get(':emailId')
  @ApiSuccessResponse(EmailResponseDto, 'Email found successfully')
  async findById(
    @UuidParam('emailId') emailId: string,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    const email = await this.emailsService.findById(emailId);

    return {
      success: true,
      message: 'Email found successfully',
      data: email,
    };
  }

  @Post()
  @ApiCreatedSuccessResponse(EmailResponseDto, 'Email created successfully')
  async create(
    @Body() dto: CreateEmailDto,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    const email = await this.emailsService.create(dto);

    return {
      success: true,
      message: 'Email created successfully',
      data: email,
    };
  }

  @Put('bulk')
  @ApiPaginationResponse(EmailResponseDto, 'Emails saved successfully')
  async upsertMany(
    @Body() dto: UpsertManyEmailsDto,
  ): Promise<ApiPaginationResponseDto<EmailResponseDto>> {
    const emails = await this.emailsService.upsertMany(dto);

    return {
      success: true,
      message: 'Emails saved successfully',
      data: emails,
      total: emails.length,
    };
  }

  @Delete('bulk')
  @ApiSuccessResponseNoData('Emails deleted successfully')
  async deleteMany(@Body() dto: DeleteManyEmailsDto): Promise<ApiResponseDto> {
    await this.emailsService.deleteManyForContact(dto);

    return {
      success: true,
      message: 'Emails deleted successfully',
    };
  }

  @Put(':emailId')
  @ApiSuccessResponse(EmailResponseDto, 'Email updated successfully')
  async update(
    @UuidParam('emailId') emailId: string,
    @Body() dto: UpdateEmailDto,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    const email = await this.emailsService.update(emailId, dto);
    return {
      success: true,
      message: 'Email updated successfully',
      data: email,
    };
  }

  @Delete(':emailId')
  @ApiSuccessResponseNoData('Email deleted successfully')
  async delete(
    @UuidParam('emailId') emailId: string,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    await this.emailsService.delete(emailId);

    return {
      success: true,
      message: 'Email deleted successfully',
    };
  }

  @Patch(':emailId/restore')
  @ApiSuccessResponseNoData('Email restored successfully')
  async restore(
    @UuidParam('emailId') emailId: string,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    await this.emailsService.restore(emailId);

    return {
      success: true,
      message: 'Email restored successfully',
    };
  }

  @Patch(':emailId/primary')
  @ApiSuccessResponse(EmailResponseDto, 'Primary email set successfully')
  async setPrimary(
    @UuidParam('emailId') emailId: string,
  ): Promise<ApiResponseDto<EmailResponseDto>> {
    const email = await this.emailsService.setPrimary(emailId);

    return {
      success: true,
      message: 'Primary email set successfully',
      data: email,
    };
  }
}
