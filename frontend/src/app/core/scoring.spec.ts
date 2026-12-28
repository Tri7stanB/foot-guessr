import { applyMode, clubsCost, remainingPoints } from './scoring';

describe('scoring', () => {
  it('part de 100 points', () => {
    expect(remainingPoints(new Set(), 5, 0)).toBe(100);
  });

  it('retire le coût des indices : 5 clubs, deux dévoilés et la nationalité', () => {
    const points = remainingPoints(new Set(['club-1', 'club-3', 'nationality']), 5, 0);
    expect(points).toBe(60);
    expect(applyMode(points, true)).toBe(60);
    expect(applyMode(points, false)).toBe(90);
  });

  it('retire 5 points par mauvaise réponse', () => {
    expect(remainingPoints(new Set(['position', 'birthDate']), 5, 2)).toBe(75);
  });

  it('ne descend jamais sous 5 points', () => {
    expect(remainingPoints(new Set(), 5, 50)).toBe(5);
  });

  it('fait toujours coûter 60 points à la carrière complète', () => {
    for (let hidden = 1; hidden <= 25; hidden++) {
      expect(clubsCost(hidden, hidden)).toBe(60);
    }
  });

  it('gère les joueurs sans club ou avec un seul club', () => {
    expect(remainingPoints(new Set(), 0, 0)).toBe(100);
    expect(remainingPoints(new Set(), 1, 0)).toBe(100);
  });
});
