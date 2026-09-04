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
  CreateContactAddressDto,
  UpdateContactAddressDto,
} from '@/auth/contact-addresses/dto';
import { ContactAddressesService } from '@/auth/contact-addresses/service';

@Controller('admin/contact-addresses')
@ApiTags('Contact Addresses')
export class ContactAddressesController {
  constructor(
    private readonly contactAddressesService: ContactAddressesService,
  ) {}

  @Post()
  create(@Body() createContactAddressDto: CreateContactAddressDto) {
    return this.contactAddressesService.create(createContactAddressDto);
  }

  @Get()
  findAll() {
    return this.contactAddressesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactAddressesService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContactAddressDto: UpdateContactAddressDto,
  ) {
    return this.contactAddressesService.update(+id, updateContactAddressDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactAddressesService.remove(+id);
  }
}
