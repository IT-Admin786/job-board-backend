import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactMembershipHistoryEntity } from '@/auth/contact-membership-history/entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactMembershipHistoryEntity], 'postgres'),
  ],
})
export class ContactMembershipHistoryModule {}
