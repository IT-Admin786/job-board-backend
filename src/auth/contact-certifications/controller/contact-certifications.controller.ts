import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import {
  CreateContactCertificationDto,
  UpdateContactCertificationDto,
} from '@/auth/contact-certifications/dto';
import { ContactCertificationsService } from '@/auth/contact-certifications/service';

@Controller('admin/contact-certifications')
@ApiTags('Contact Certifications')
export class ContactCertificationsController {
  constructor(
    private readonly contactCertificationsService: ContactCertificationsService,
  ) {}

  @Post()
  create(@Body() createContactCertificationDto: CreateContactCertificationDto) {
    return this.contactCertificationsService.create(
      createContactCertificationDto,
    );
  }

  @Get()
  findAll() {
    return this.contactCertificationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactCertificationsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContactCertificationDto: UpdateContactCertificationDto,
  ) {
    return this.contactCertificationsService.update(
      +id,
      updateContactCertificationDto,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactCertificationsService.remove(+id);
  }
}
