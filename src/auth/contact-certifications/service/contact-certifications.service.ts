import { Injectable } from '@nestjs/common';

import {
  CreateContactCertificationDto,
  UpdateContactCertificationDto,
} from '@/auth/contact-certifications/dto';

@Injectable()
export class ContactCertificationsService {
  create(_createContactCertificationDto: CreateContactCertificationDto) {
    return 'This action adds a new contactCertification';
  }

  findAll() {
    return `This action returns all contactCertifications`;
  }

  findOne(id: number) {
    return `This action returns a #${id} contactCertification`;
  }

  update(
    id: number,
    _updateContactCertificationDto: UpdateContactCertificationDto,
  ) {
    return `This action updates a #${id} contactCertification`;
  }

  remove(id: number) {
    return `This action removes a #${id} contactCertification`;
  }
}
