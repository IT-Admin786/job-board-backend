export type PointType = {
  type: 'Point';
  coordinates: CoordinateType;
};

export type CoordinateType = [number, number]; // uses [longitude, latitude]
