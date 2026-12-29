import { Contract } from './models';

/** Hauteur, dans une rangée, du centre des pions les plus hauts. */
const DISC_CENTER = 36;

export interface PitchNode {
  /** Position dans la carrière ; la dernière est celle du ballon (le nom à trouver). */
  index: number;
  /** Colonne CSS, à partir de 1. */
  column: number;
  /** Décalage vertical en pixels, pour dessiner la vague. */
  offset: number;
}

export interface PitchRow {
  columns: number;
  nodes: PitchNode[];
  /** Tracé des passes de la rangée : x en pourcentage, y en pixels. */
  path: string;
  height: number;
  /** Passe venant de la rangée du dessus, puis passe vers celle du dessous. */
  from: { x: number; y: number } | null;
  to: { x: number; y: number } | null;
}

/**
 * Place `count` étapes sur des rangées d'au plus `maxColumns`, parcourues en serpentin : une
 * rangée sur deux va de droite à gauche, pour que les passes ne traversent jamais le terrain.
 */
export function pitchRows(count: number, maxColumns: number): PitchRow[] {
  const single = count <= maxColumns;
  const columns = single ? count : maxColumns;
  const wide = maxColumns > 3;
  const wave = single ? (wide ? 100 : 40) : wide ? 28 : 12;

  const rows: PitchRow[] = [];
  for (let start = 0; start < count; start += columns) {
    const reversed = rows.length % 2 === 1;
    const nodes = Array.from({ length: Math.min(columns, count - start) }, (_, i) => {
      const column = reversed ? columns - i : i + 1;
      return { index: start + i, column, offset: column % 2 === 1 ? wave : 0 };
    });
    const points = nodes.map((node) => ({
      x: ((node.column - 0.5) * 100) / columns,
      y: DISC_CENTER + node.offset,
    }));
    rows.push({
      columns,
      nodes,
      path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y}`).join(' '),
      height: wave + 2 * DISC_CENTER,
      from: start > 0 ? points[0] : null,
      to: start + columns < count ? points[points.length - 1] : null,
    });
  }
  return rows;
}

export function contractYears({ startYear, endYear }: Contract): string {
  if (endYear === null) {
    return `depuis ${startYear}`;
  }
  return startYear === endYear ? `${startYear}` : `${startYear}–${endYear}`;
}
