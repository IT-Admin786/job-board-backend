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
  CreateContactEducationDto,
  UpdateContactEducationDto,
} from '@/auth/contact-educations/dto';
import { ContactEducationsService } from '@/auth/contact-educations/service';

@Controller('admin/contact-educations')
@ApiTags('Contact Educations')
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
