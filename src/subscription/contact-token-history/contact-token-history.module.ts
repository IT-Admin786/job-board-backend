import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactTokenHistoryEntity } from '@/subscription/contact-token-history/entity';

@Module({
  imports: [TypeOrmModule.forFeature([ContactTokenHistoryEntity], 'postgres')],
})
export class ContactTokenHistoryModule {}
