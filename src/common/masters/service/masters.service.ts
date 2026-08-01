import { Injectable } from '@nestjs/common';

import { CreateMasterDto, UpdateMasterDto } from '@/common/masters/dto';

@Injectable()
export class MastersService {
  create(_createMasterDto: CreateMasterDto) {
    return 'This action adds a new master';
  }

  findAll() {
    return `This action returns all masters`;
  }

  findOne(id: number) {
    return `This action returns a #${id} master`;
  }

  update(id: number, _updateMasterDto: UpdateMasterDto) {
    return `This action updates a #${id} master`;
  }

  remove(id: number) {
    return `This action removes a #${id} master`;
  }
}
