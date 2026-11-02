import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DataExportEntity } from '@/common/data-exports/entity';

@Module({
  imports: [TypeOrmModule.forFeature([DataExportEntity], 'postgres')],
})
export class DataExportsModule {}
