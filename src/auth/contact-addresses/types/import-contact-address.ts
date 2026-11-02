import { CreateContactAddressDto } from '@/auth/contact-addresses/dto';

// A contact address from the bulk contact import (see ContactsImporter).
// The location is built from the coordinates.
export type ContactAddressImport = CreateContactAddressDto;
