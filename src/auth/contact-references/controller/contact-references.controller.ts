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
  CreateContactReferenceDto,
  UpdateContactReferenceDto,
} from '@/auth/contact-references/dto';
import { ContactReferencesService } from '@/auth/contact-references/service';

@Controller('admin/contact-references')
@ApiTags('Contact References')
export class ContactReferencesController {
  constructor(
    private readonly contactReferencesService: ContactReferencesService,
  ) {}

  @Post()
  create(@Body() createContactReferenceDto: CreateContactReferenceDto) {
    return this.contactReferencesService.create(createContactReferenceDto);
  }

  @Get()
  findAll() {
    return this.contactReferencesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactReferencesService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContactReferenceDto: UpdateContactReferenceDto,
  ) {
    return this.contactReferencesService.update(+id, updateContactReferenceDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactReferencesService.remove(+id);
  }
}
