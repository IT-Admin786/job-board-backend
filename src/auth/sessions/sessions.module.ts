import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SessionsController } from './controller';
import { SessionEntity } from './entity';
import { SessionRepository } from './repository';
import { SessionsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([SessionEntity], 'postgres')],
  controllers: [SessionsController],
  providers: [SessionsService, SessionRepository],
  exports: [SessionsService],
})
export class SessionsModule {}
