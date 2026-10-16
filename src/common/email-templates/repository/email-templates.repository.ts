import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';
import { FindEmailTemplateDto } from '@/common/email-templates/dto';
import { EmailTemplateEntity } from '@/common/email-templates/entity';
import {
  EmailTemplateCreate,
  EmailTemplateFindOne,
  EmailTemplateUpdate,
  EmailTemplateVariableCreate,
} from '@/common/email-templates/types';
import { ActiveStatusEnum } from '@/shared/types';
import { paginate } from '@/shared/utils';

@Injectable()
export class EmailTemplateRepository {
  constructor(
    @InjectRepository(EmailTemplateEntity, 'postgres')
    private readonly repository: Repository<EmailTemplateEntity>,
  ) {}

  async findAll(dto: FindEmailTemplateDto) {
    const queryBuilder = this.repository
      .createQueryBuilder('emailTemplate')
      .leftJoinAndSelect('emailTemplate.variables', 'variable');

    if (dto.search) {
      queryBuilder.andWhere('emailTemplate.name ILIKE :search', {
        search: `%${dto.search}%`,
      });
    }

    if (dto.status === ActiveStatusEnum.INACTIVE) {
      queryBuilder.andWhere('emailTemplate.deactivatedAt IS NOT NULL');
    } else if (dto.status !== ActiveStatusEnum.ALL) {
      queryBuilder.andWhere('emailTemplate.deactivatedAt IS NULL');
    }

    paginate(queryBuilder, { reqPage: dto.page, reqLimit: dto.limit });

    return queryBuilder.getManyAndCount();
  }

  async findOne(dto: EmailTemplateFindOne, ignoreId?: string) {
    const queryBuilder = this.repository.createQueryBuilder('emailTemplate');

    if (dto.name) {
      queryBuilder.andWhere('emailTemplate.name ILIKE :name', {
        name: dto.name,
      });
    }

    if (ignoreId) {
      queryBuilder.andWhere(
        'emailTemplate.emailTemplateId <> :emailTemplateId',
        { emailTemplateId: ignoreId },
      );
    }

    return queryBuilder.getOne();
  }

  async findById(emailTemplateId: string, withDeleted: boolean = false) {
    return this.repository.findOne({
      where: { emailTemplateId },
      relations: { variables: true },
      withDeleted,
    });
  }

  // Active (not deactivated) template by its unique name, for sending.
  async findActiveByName(name: string) {
    return this.repository
      .createQueryBuilder('emailTemplate')
      .leftJoinAndSelect('emailTemplate.variables', 'variable')
      .where('emailTemplate.name = :name', { name })
      .andWhere('emailTemplate.deactivatedAt IS NULL')
      .getOne();
  }

  async create(
    dto: EmailTemplateCreate,
    variables: EmailTemplateVariableCreate[] = [],
  ) {
    return this.repository.manager.transaction(async (manager) => {
      const emailTemplate = await manager.save(
        manager.create(EmailTemplateEntity, dto),
      );

      await this.saveVariables(
        manager,
        emailTemplate.emailTemplateId,
        variables,
      );

      return emailTemplate;
    });
  }

  // When variables are passed they replace the existing ones; when omitted
  // the existing variables are left untouched.
  async update(
    emailTemplate: EmailTemplateEntity,
    dto: EmailTemplateUpdate,
    variables?: EmailTemplateVariableCreate[],
  ) {
    return this.repository.manager.transaction(async (manager) => {
      // The variables relation has no cascade, so saving the template never
      // touches its variable rows.
      manager.merge(EmailTemplateEntity, emailTemplate, dto);
      await manager.save(emailTemplate);

      if (variables) {
        await manager.delete(EmailTemplateVariableEntity, {
          emailTemplateId: emailTemplate.emailTemplateId,
        });
        await this.saveVariables(
          manager,
          emailTemplate.emailTemplateId,
          variables,
        );
      }

      return emailTemplate;
    });
  }

  async deactivate(emailTemplate: EmailTemplateEntity) {
    emailTemplate.deactivatedAt = new Date();
    return this.repository.save(emailTemplate);
  }

  async activate(emailTemplate: EmailTemplateEntity) {
    emailTemplate.deactivatedAt = null;
    return this.repository.save(emailTemplate);
  }

  async delete(emailTemplate: EmailTemplateEntity) {
    emailTemplate.deletedAt = new Date();
    return this.repository.save(emailTemplate);
  }

  async restore(emailTemplate: EmailTemplateEntity) {
    emailTemplate.deletedAt = null;
    return this.repository.save(emailTemplate);
  }

  private async saveVariables(
    manager: EntityManager,
    emailTemplateId: string,
    variables: EmailTemplateVariableCreate[],
  ) {
    if (!variables.length) {
      return;
    }

    await manager.save(
      variables.map((variable) =>
        manager.create(EmailTemplateVariableEntity, {
          ...variable,
          emailTemplateId,
        }),
      ),
    );
  }
}
