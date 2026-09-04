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
  CreateContactPermissionDto,
  UpdateContactPermissionDto,
} from '@/auth/contact-permissions/dto';
import { ContactPermissionsService } from '@/auth/contact-permissions/service';

@Controller('admin/contact-permissions')
@ApiTags('Contact Permissions')
export class ContactPermissionsController {
  constructor(
    private readonly contactPermissionsService: ContactPermissionsService,
  ) {}

  @Post()
  create(@Body() _createContactPermissionDto: CreateContactPermissionDto) {
    return this.contactPermissionsService.create(_createContactPermissionDto);
  }

  @Get()
  findAll() {
    return this.contactPermissionsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactPermissionsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() _updateContactPermissionDto: UpdateContactPermissionDto,
  ) {
    return this.contactPermissionsService.update(
      +id,
      _updateContactPermissionDto,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactPermissionsService.remove(+id);
  }
}
