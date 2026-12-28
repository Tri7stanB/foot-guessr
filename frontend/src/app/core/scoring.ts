/** Barème d'une manche : on part de 100 points et chaque indice dévoilé en retire. */
export const ROUND_POINTS = 100;
export const MIN_WIN_POINTS = 5;
export const WRONG_GUESS_COST = 5;
export const HARD_MODE_MULTIPLIER = 1.5;

export const INFO_COSTS = {
  position: 5,
  nationality: 10,
  birthDate: 10,
} as const;

/** Coût de l'ensemble des clubs masqués, quelle que soit la longueur de la carrière. */
const ALL_CLUBS_COST = 60;

/**
 * Coût cumulé de `revealed` clubs sur `hidden` clubs masqués. On arrondit le cumul plutôt
 * que chaque club, pour que le total fasse toujours exactement 60.
 */
export function clubsCost(revealed: number, hidden: number): number {
  return hidden === 0 ? 0 : Math.round((ALL_CLUBS_COST * revealed) / hidden);
}

/** Points que rapporterait une bonne réponse, avant le multiplicateur du mode Difficile. */
export function remainingPoints(
  infos: ReadonlySet<string>,
  clubCount: number,
  wrongGuesses: number,
): number {
  let cost = wrongGuesses * WRONG_GUESS_COST;

  for (const [info, infoCost] of Object.entries(INFO_COSTS)) {
    if (infos.has(info)) {
      cost += infoCost;
    }
  }

  const revealedClubs = [...infos].filter((info) => info.startsWith('club-')).length;
  cost += clubsCost(revealedClubs, Math.max(0, clubCount - 1));

  return Math.max(MIN_WIN_POINTS, ROUND_POINTS - cost);
}

export function applyMode(points: number, famousOnly: boolean): number {
  return famousOnly ? points : Math.round(points * HARD_MODE_MULTIPLIER);
}
