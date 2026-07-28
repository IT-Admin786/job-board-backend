import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ContactAddressesService } from '@/auth/contact-addresses/services';
import { CreateContactAddressDto } from '@/auth/contact-addresses/dto';
import { UpdateContactAddressDto } from '@/auth/contact-addresses/dto';

@Controller('contact-addresses')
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
