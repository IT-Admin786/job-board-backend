import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmailTemplatesAdminController } from './controller';
import { EmailTemplateEntity } from './entity';
import { EmailTemplateRepository } from './repository';
import { EmailTemplatesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([EmailTemplateEntity], 'postgres')],
  controllers: [EmailTemplatesAdminController],
  providers: [EmailTemplatesService, EmailTemplateRepository],
  exports: [EmailTemplatesService],
})
export class EmailTemplatesModule {}
