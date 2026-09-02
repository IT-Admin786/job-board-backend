import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { StaffRolesModule } from '@/auth/staff-roles/staff-roles.module';
import { StaffsController } from './controller';
import { StaffEntity } from './entity';
import { StaffRepository } from './repository';
import { StaffsService } from './service';

@Module({
  imports: [
    TypeOrmModule.forFeature([StaffEntity], 'postgres'),
    StaffRolesModule,
  ],
  controllers: [StaffsController],
  providers: [StaffsService, StaffRepository],
  exports: [StaffsService],
})
export class StaffsModule {}
