import z from 'zod';

export const locationAddressAutocompleteSchema = z.object({
  name: z.string().optional(),
  house_number: z.string().optional(),
  road: z.string().optional(),
  neighbourhood: z.string().optional(),
  suburb: z.string().optional(),
  city: z.string().optional(),
  county: z.string().optional(),
  state: z.string().optional(),
  state_code: z.string().optional(),
  postcode: z.string().optional(),
  country: z.string().optional(),
  country_code: z.string().optional(),
});

export const locationAutocompleteSchema = z.object({
  place_id: z.string().optional(),
  osm_id: z.string().optional(),
  osm_type: z.string().optional(),
  licence: z.string().optional(),
  lat: z.string().optional(),
  lon: z.string().optional(),
  boundingbox: z.array(z.string()).optional(),
  class: z.string().optional(),
  type: z.string().optional(),
  display_name: z.string().optional(),
  display_place: z.string().optional(),
  display_address: z.string().optional(),
  address: locationAddressAutocompleteSchema.optional(),
});

export const locationAutocompleteDataSchema = z.array(
  locationAutocompleteSchema,
);

export type LocationIQAutocomplete = z.infer<typeof locationAutocompleteSchema>;

export type LocationIQAutocompleteData = z.infer<
  typeof locationAutocompleteDataSchema
>;
