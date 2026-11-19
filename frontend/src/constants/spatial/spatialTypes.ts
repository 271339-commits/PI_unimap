import { EvaluatedEnvironmentDTO } from '../../types/api';

export interface SpatialLandmarkInfo {
  id: string;
  code: string;
  shortLabel: string;
  name: string;
  blockName: string;
  blockFilterKey: string;
  sector: string;
  floorName: string;
  isAcademicBackendRoom: boolean;
  status: 'FREE' | 'OCCUPIED' | 'BLOCKED' | 'INACTIVE' | 'UNUSABLE';
  statusLabel: string;
  hexColor: string;
  subjectName: string;
  professorName: string;
  classGroupName: string;
  scheduleLabel: string;
  capacityLabel: string;
  walkTime: string;
  routeWaypoints: Array<[number, number]>;
  blockOrigin: [number, number, number];
  localCenter: [number, number];
  targetX: number;
  targetY: number;
  evaluatedEnv?: EvaluatedEnvironmentDTO;
}

// Converte coordenadas locais de uma bolinha dentro de um bloco rotacionado para coordenadas globais do SVG
export function toWorldCoords(
  blockX: number,
  blockY: number,
  deg: number,
  localX: number,
  localY: number
): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: Math.round(blockX + (localX * cos - localY * sin)),
    y: Math.round(blockY + (localX * sin + localY * cos)),
  };
}

