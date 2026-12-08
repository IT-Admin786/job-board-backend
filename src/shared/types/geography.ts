export type PointType = {
  type: 'Point';
  coordinates: CoordinateType;
};

export type CoordinateType = [number, number]; // uses [longitude, latitude]

// LocationIQ autocomplete layers we search in.
export enum LocationIqLayerEnum {
  CITY = 'city',
  POSTCODE = 'postcode',
}
