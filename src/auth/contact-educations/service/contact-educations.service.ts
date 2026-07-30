import { Injectable } from '@nestjs/common';

import {
  CreateContactEducationDto,
  UpdateContactEducationDto,
} from '@/auth/contact-educations/dto';

@Injectable()
export class ContactEducationsService {
  create(_createContactEducationDto: CreateContactEducationDto) {
    return 'This action adds a new contactEducation';
  }

  findAll() {
    return `This action returns all contactEducations`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactEducation`;
  }

  update(id: number, _updateContactEducationDto: UpdateContactEducationDto) {
    return `This action updates a #${id} contactEducation`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactEducation`;
  }
}
