import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RolesController } from './controller';
import { RoleEntity } from './entity';
import { RolesService } from './service';

@Module({
  imports: [TypeOrmModule.forFeature([RoleEntity], 'postgres')],
  controllers: [RolesController],
  providers: [RolesService],
})
export class RolesModule {}
