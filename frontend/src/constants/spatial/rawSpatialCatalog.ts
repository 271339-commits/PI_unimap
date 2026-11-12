import { BLOCK_7_SPATIAL_ROOMS } from './block7Rooms';
import { CAMPUS_CONTEXT_SPATIAL_ROOMS } from './campusContextRooms';
import { CENTRAL_BLOCKS_SPATIAL_ROOMS } from './centralBlocksRooms';
import { RawSpatialRoomDef } from './spatialTypes';

export const RAW_SPATIAL_DEFINITIONS: RawSpatialRoomDef[] = [
  ...CENTRAL_BLOCKS_SPATIAL_ROOMS,
  ...CAMPUS_CONTEXT_SPATIAL_ROOMS,
  ...BLOCK_7_SPATIAL_ROOMS,
];

