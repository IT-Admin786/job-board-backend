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
  CreateEmailTemplateDto,
  EmailTemplateResponseDto,
  FindEmailTemplateDto,
  UpdateEmailTemplateDto,
} from '@/common/email-templates/dto';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import { EmailTemplatesService } from '@/common/email-templates/service';
import {
  ApiCreatedSuccessResponse,
  ApiPaginationResponse,
  ApiSuccessResponse,
  ApiSuccessResponseNoData,
  UuidParam,
} from '@/shared/decorators';
import { ApiPaginationResponseDto, ApiResponseDto } from '@/shared/dto';
import { StaffAuth } from '@/shared/modules/authentication/decorator';

@Controller('admin/email-templates')
@ApiTags('Email Templates Admin')
@StaffAuth()
export class EmailTemplatesAdminController {
  constructor(private readonly emailTemplatesService: EmailTemplatesService) {}

  @Get()
  @ApiOperation({
    summary: 'Find email templates based on filters',
  })
  @ApiPaginationResponse(
    EmailTemplateResponseDto,
    'Email templates fetched successfully',
  )
  async findAll(
    @Query() dto: FindEmailTemplateDto,
  ): Promise<ApiPaginationResponseDto<EmailTemplateEntity>> {
    const { data, total } = await this.emailTemplatesService.findAll(dto);

    return {
      success: true,
      message: 'Email templates fetched successfully',
      data,
      total,
    };
  }

  @Get(':emailTemplateId')
  @ApiOperation({
    summary: 'Find email template based on email template id',
  })
  @ApiSuccessResponse(
    EmailTemplateResponseDto,
    'Email template found successfully',
  )
  async findById(
    @UuidParam('emailTemplateId') emailTemplateId: string,
  ): Promise<ApiResponseDto<EmailTemplateEntity>> {
    const emailTemplate =
      await this.emailTemplatesService.findById(emailTemplateId);

    return {
      success: true,
      message: 'Email template found successfully',
      data: emailTemplate,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create new email template' })
  @ApiCreatedSuccessResponse(
    EmailTemplateResponseDto,
    'Email template created successfully',
  )
  async create(
    @Body() dto: CreateEmailTemplateDto,
  ): Promise<ApiResponseDto<EmailTemplateEntity>> {
    const emailTemplate = await this.emailTemplatesService.create(dto);

    return {
      success: true,
      message: 'Email template created successfully',
      data: emailTemplate,
    };
  }

  @Put(':emailTemplateId')
  @ApiOperation({ summary: 'Update email template data' })
  @ApiSuccessResponse(
    EmailTemplateResponseDto,
    'Email template updated successfully',
  )
  async update(
    @UuidParam('emailTemplateId') emailTemplateId: string,
    @Body() dto: UpdateEmailTemplateDto,
  ): Promise<ApiResponseDto<EmailTemplateEntity>> {
    const emailTemplate = await this.emailTemplatesService.update(
      emailTemplateId,
      dto,
    );

    return {
      success: true,
      message: 'Email template updated successfully',
      data: emailTemplate,
    };
  }

  @Patch(':emailTemplateId/activate')
  @ApiOperation({ summary: 'Activate the email template' })
  @ApiSuccessResponse(
    EmailTemplateResponseDto,
    'Email template activated successfully',
  )
  async activate(
    @UuidParam('emailTemplateId') emailTemplateId: string,
  ): Promise<ApiResponseDto<EmailTemplateEntity>> {
    const emailTemplate =
      await this.emailTemplatesService.activate(emailTemplateId);

    return {
      success: true,
      message: 'Email template activated successfully',
      data: emailTemplate,
    };
  }

  @Patch(':emailTemplateId/deactivate')
  @ApiOperation({ summary: 'Deactivate the email template' })
  @ApiSuccessResponse(
    EmailTemplateResponseDto,
    'Email template deactivated successfully',
  )
  async deactivate(
    @UuidParam('emailTemplateId') emailTemplateId: string,
  ): Promise<ApiResponseDto<EmailTemplateEntity>> {
    const emailTemplate =
      await this.emailTemplatesService.deactivate(emailTemplateId);

    return {
      success: true,
      message: 'Email template deactivated successfully',
      data: emailTemplate,
    };
  }

  @Delete(':emailTemplateId')
  @ApiOperation({ summary: 'Delete email template data' })
  @ApiSuccessResponseNoData('Email template deleted successfully')
  async delete(
    @UuidParam('emailTemplateId') emailTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.emailTemplatesService.delete(emailTemplateId);

    return {
      success: true,
      message: 'Email template deleted successfully',
    };
  }

  @Patch(':emailTemplateId/restore')
  @ApiOperation({ summary: 'Restore email template data' })
  @ApiSuccessResponseNoData('Email template restored successfully')
  async restore(
    @UuidParam('emailTemplateId') emailTemplateId: string,
  ): Promise<ApiResponseDto> {
    await this.emailTemplatesService.restore(emailTemplateId);

    return {
      success: true,
      message: 'Email template restored successfully',
    };
  }
}
