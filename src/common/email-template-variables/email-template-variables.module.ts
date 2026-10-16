import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmailTemplateVariableEntity } from '@/common/email-template-variables/entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([EmailTemplateVariableEntity], 'postgres'),
  ],
})
export class EmailTemplateVariablesModule {}
