import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateEmailTemplateDto,
  CreateEmailTemplateVariableDto,
  FindEmailTemplateDto,
  UpdateEmailTemplateDto,
} from '@/common/email-templates/dto';
import { EmailTemplateRepository } from '@/common/email-templates/repository';
import { EmailTemplateFindOne } from '@/common/email-templates/types';
import { sanitizeEmailHtml } from '@/shared/modules/email/utils';

@Injectable()
export class EmailTemplatesService {
  constructor(
    private readonly emailTemplateRepository: EmailTemplateRepository,
  ) {}

  async findAll(dto: FindEmailTemplateDto) {
    const [emailTemplates, total] =
      await this.emailTemplateRepository.findAll(dto);

    return { data: emailTemplates, total };
  }

  async findById(emailTemplateId: string) {
    const emailTemplate =
      await this.emailTemplateRepository.findById(emailTemplateId);

    if (!emailTemplate) {
      throw new NotFoundException('Email template not found');
    }

    return emailTemplate;
  }

  // Used by EmailService when sending - deactivated templates can't be sent.
  async findActiveByName(name: string) {
    const emailTemplate =
      await this.emailTemplateRepository.findActiveByName(name);

    if (!emailTemplate) {
      throw new NotFoundException(`Email template "${name}" not found`);
    }

    return emailTemplate;
  }

  async create(dto: CreateEmailTemplateDto) {
    await this.checkExistingEmailTemplate({ name: dto.name });

    const { deactivated, variables, html: rawHtml, ...rest } = dto;
    const html = this.sanitizeHtml(rawHtml);

    this.checkBody(html, dto.text);
    this.checkVariables(variables);

    const emailTemplate = await this.emailTemplateRepository.create(
      {
        ...rest,
        html,
        deactivatedAt: deactivated ? new Date() : null,
      },
      variables,
    );

    return this.findById(emailTemplate.emailTemplateId);
  }

  async update(emailTemplateId: string, dto: UpdateEmailTemplateDto) {
    const emailTemplate = await this.findById(emailTemplateId);

    if (dto.name) {
      await this.checkExistingEmailTemplate(
        { name: dto.name },
        emailTemplateId,
      );
    }

    const { deactivated, variables, html: rawHtml, ...rest } = dto;
    const html = this.sanitizeHtml(rawHtml);

    this.checkBody(
      html !== undefined ? html : emailTemplate.html,
      dto.text !== undefined ? dto.text : emailTemplate.text,
    );
    this.checkVariables(variables);

    await this.emailTemplateRepository.update(
      emailTemplate,
      {
        ...rest,
        ...(html !== undefined && { html }),
        ...(deactivated !== undefined && {
          deactivatedAt: deactivated ? new Date() : null,
        }),
      },
      variables,
    );

    return this.findById(emailTemplateId);
  }

  async activate(emailTemplateId: string) {
    const emailTemplate = await this.findById(emailTemplateId);
    return this.emailTemplateRepository.activate(emailTemplate);
  }

  async deactivate(emailTemplateId: string) {
    const emailTemplate = await this.findById(emailTemplateId);
    return this.emailTemplateRepository.deactivate(emailTemplate);
  }

  async delete(emailTemplateId: string) {
    const emailTemplate = await this.findById(emailTemplateId);
    return this.emailTemplateRepository.delete(emailTemplate);
  }

  async restore(emailTemplateId: string) {
    const emailTemplate = await this.emailTemplateRepository.findById(
      emailTemplateId,
      true,
    );

    if (!emailTemplate) {
      throw new NotFoundException('Email template not found');
    }

    return this.emailTemplateRepository.restore(emailTemplate);
  }

  // ====== Helper functions ======

  async checkExistingEmailTemplate(
    dto: EmailTemplateFindOne,
    ignoreId?: string,
  ) {
    const existingEmailTemplate = await this.emailTemplateRepository.findOne(
      dto,
      ignoreId,
    );

    if (existingEmailTemplate !== null) {
      throw new ConflictException(
        'Email template with same name already exists',
      );
    }
  }

  // Stored html is sanitized on save so the table never holds scripts, event
  // handlers or unsafe URLs. {{placeholders}} survive sanitization, and the
  // rendered html is sanitized again when sending.
  private sanitizeHtml(html?: string) {
    return html ? sanitizeEmailHtml(html) : html;
  }

  // Mirrors CHK_EMAIL_TEMPLATES_BODY so the client gets a 400, not a 500.
  private checkBody(html?: string | null, text?: string | null) {
    if (!html && !text) {
      throw new BadRequestException('Email template requires html or text');
    }
  }

  private checkVariables(variables?: CreateEmailTemplateVariableDto[]) {
    const names = (variables ?? []).map(({ name }) => name);
    const duplicates = names.filter(
      (name, index) => names.indexOf(name) !== index,
    );

    if (duplicates.length) {
      throw new BadRequestException(
        `Duplicate email template variables: ${[...new Set(duplicates)].join(', ')}`,
      );
    }
  }
}
