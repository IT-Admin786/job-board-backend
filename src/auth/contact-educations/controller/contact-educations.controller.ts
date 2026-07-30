import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';

import { ContactEducationsService } from '@/auth/contact-educations/service';
import {
  CreateContactEducationDto,
  UpdateContactEducationDto,
} from '@/auth/contact-educations/dto';

@Controller('contact-educations')
export class ContactEducationsController {
  constructor(
    private readonly contactEducationsService: ContactEducationsService,
  ) {}

  @Post()
  create(@Body() createContactEducationDto: CreateContactEducationDto) {
    return this.contactEducationsService.create(createContactEducationDto);
  }

  @Get()
  findAll() {
    return this.contactEducationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactEducationsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContactEducationDto: UpdateContactEducationDto,
  ) {
    return this.contactEducationsService.update(+id, updateContactEducationDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactEducationsService.remove(+id);
  }
}
