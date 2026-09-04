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
  CreateContactEmploymentHistoryDto,
  UpdateContactEmploymentHistoryDto,
} from '@/auth/contact-employment-histories/dto';
import { ContactEmploymentHistoriesService } from '@/auth/contact-employment-histories/service';

@Controller('admin/contact-employment-histories')
@ApiTags('Contact Employment Histories')
export class ContactEmploymentHistoriesController {
  constructor(
    private readonly contactEmploymentHistoriesService: ContactEmploymentHistoriesService,
  ) {}

  @Post()
  create(
    @Body()
    createContactEmploymentHistoryDto: CreateContactEmploymentHistoryDto,
  ) {
    return this.contactEmploymentHistoriesService.create(
      createContactEmploymentHistoryDto,
    );
  }

  @Get()
  findAll() {
    return this.contactEmploymentHistoriesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactEmploymentHistoriesService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateContactEmploymentHistoryDto: UpdateContactEmploymentHistoryDto,
  ) {
    return this.contactEmploymentHistoriesService.update(
      +id,
      updateContactEmploymentHistoryDto,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactEmploymentHistoriesService.remove(+id);
  }
}
