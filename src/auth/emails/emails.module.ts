import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { EmailsAdminController } from './controller';
import { EmailEntity } from './entity';
import { EmailRepository } from './repository';
import { EmailsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([EmailEntity], 'postgres')],
  controllers: [EmailsAdminController],
  providers: [EmailsService, EmailRepository],
  exports: [EmailsService],
})
export class EmailsModule {}
