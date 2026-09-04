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
  CreateContactLanguageDto,
  UpdateContactLanguageDto,
} from '@/auth/contact-languages/dto';
import { ContactLanguagesService } from '@/auth/contact-languages/service';

@Controller('admin/contact-languages')
@ApiTags('Contact Languages')
export class ContactLanguagesController {
  constructor(
    private readonly contactLanguagesService: ContactLanguagesService,
  ) {}

  @Post()
  create(@Body() _createContactLanguageDto: CreateContactLanguageDto) {
    return this.contactLanguagesService.create(_createContactLanguageDto);
  }

  @Get()
  findAll() {
    return this.contactLanguagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactLanguagesService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() _updateContactLanguageDto: UpdateContactLanguageDto,
  ) {
    return this.contactLanguagesService.update(+id, _updateContactLanguageDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactLanguagesService.remove(+id);
  }
}
