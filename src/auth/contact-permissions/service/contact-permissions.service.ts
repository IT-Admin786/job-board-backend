import { Injectable } from '@nestjs/common';

import {
  CreateContactPermissionDto,
  UpdateContactPermissionDto,
} from '@/auth/contact-permissions/dto';

@Injectable()
export class ContactPermissionsService {
  create(_createContactPermissionDto: CreateContactPermissionDto) {
    return 'This action adds a new contactPermission';
  }

  findAll() {
    return `This action returns all contactPermissions`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactPermission`;
  }

  update(id: number, _updateContactPermissionDto: UpdateContactPermissionDto) {
    return `This action updates a #${id} contactPermission`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactPermission`;
  }
}
