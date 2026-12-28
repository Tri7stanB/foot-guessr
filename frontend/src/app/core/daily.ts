/** Un carré par joueur, pour partager son résultat sans dévoiler les réponses. */
export function scoreSquare(score: number): string {
  if (score >= 70) return '🟩';
  if (score >= 40) return '🟨';
  return score > 0 ? '🟧' : '🟥';
}

export function shareText(date: string, scores: readonly number[], url: string): string {
  const day = date.split('-').reverse().join('/');
  const total = scores.reduce((sum, score) => sum + score, 0);
  return [
    `Foot Guessr, défi du ${day}`,
    `${scores.map(scoreSquare).join('')} ${total}/${scores.length * 100}`,
    url,
  ].join('\n');
}

/** 3725000 -> « 01:02:05 » */
export function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}
