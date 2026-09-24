import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VerificationTokensController } from './controller';
import { VerificationTokenEntity } from './entity';
import { VerificationTokenRepository } from './repository';
import { VerificationTokensService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([VerificationTokenEntity], 'postgres')],
  controllers: [VerificationTokensController],
  providers: [VerificationTokensService, VerificationTokenRepository],
  exports: [VerificationTokensService],
})
export class VerificationTokensModule {}
