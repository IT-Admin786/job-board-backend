import { OmitType } from '@nestjs/swagger';

import { FindContactDto } from '@/auth/contacts/dto';

// The contact list's filters, without paging: the export holds every
// contact the list would show.
export class ExportContactDto extends OmitType(FindContactDto, [
  'page',
  'limit',
] as const) {}
