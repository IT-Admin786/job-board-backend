import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactEducationEntity } from './entity';
import { ContactEducationsController } from './controller';
import { ContactEducationsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([ContactEducationEntity], 'postgres')],
  controllers: [ContactEducationsController],
  providers: [ContactEducationsService],
  exports: [ContactEducationsService],
})
export class ContactEducationsModule {}
