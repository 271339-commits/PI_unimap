import { CAMPUS_BLOCK_ANCHORS } from '../spatial/blockAnchors';

export interface SvgBlockRectConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export interface SvgCorridorLineConfig {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SvgBlockLabelConfig {
  x: number;
  y: number;
  fill: string;
  fontSize: string;
  letterSpacing?: string;
  text: string;
}

export interface CampusBlockSvgConfig {
  id: string;
  blockCode: string | null;
  blockFilterKey: string;
  transform: string;
  rect: SvgBlockRectConfig;
  corridorLine?: SvgCorridorLineConfig;
  label: SvgBlockLabelConfig;
  roomCodes: string[];
  annex?: {
    rect: SvgBlockRectConfig;
    roomCodes: string[];
  };
}

const BLOCK_ANCHOR_BY_ID = new Map(
  CAMPUS_BLOCK_ANCHORS.map((anchor) => [anchor.id, anchor])
);

/**
 * Resolve metadados estruturais (`blockCode` e `blockFilterKey`) a partir da âncora oficial do bloco.
 */
export function getBlockAnchorMeta(id: string): {
  blockCode: string | null;
  blockFilterKey: string;
} {
  const anchor = BLOCK_ANCHOR_BY_ID.get(id);
  if (!anchor) {
    throw new Error(`Âncora não encontrada para o bloco ${id}`);
  }
  return {
    blockCode: anchor.blockCode,
    blockFilterKey: anchor.blockFilterKey,
  };
}
