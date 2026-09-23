import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OauthAccountsController } from './controller';
import { OauthAccountEntity } from './entity';
import { OauthAccountRepository } from './repository';
import { OauthAccountsService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([OauthAccountEntity], 'postgres')],
  controllers: [OauthAccountsController],
  providers: [OauthAccountsService, OauthAccountRepository],
  exports: [OauthAccountsService],
})
export class OauthAccountsModule {}
