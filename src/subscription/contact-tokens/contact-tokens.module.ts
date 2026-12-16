import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactTokenEntity } from '@/subscription/contact-tokens/entity';

@Module({
  imports: [TypeOrmModule.forFeature([ContactTokenEntity], 'postgres')],
})
export class ContactTokensModule {}
