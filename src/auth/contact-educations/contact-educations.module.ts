import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEducationsController } from './controller';
import { ContactEducationEntity } from './entity';
import { ContactEducationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactEducationEntity], 'postgres')],
  controllers: [ContactEducationsController],
  providers: [ContactEducationsService],
  exports: [ContactEducationsService],
})
export class ContactEducationsModule {}
