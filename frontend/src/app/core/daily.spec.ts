import { formatCountdown, shareText } from './daily';

describe('daily', () => {
  it('résume le résultat sans nommer les joueurs', () => {
    expect(shareText('2026-12-28', [100, 70, 40, 5, 0], 'https://exemple.fr')).toBe(
      'Foot Guessr, défi du 28/12/2026\n🟩🟩🟨🟧🟥 215/500\nhttps://exemple.fr',
    );
  });

  it('formate le compte à rebours', () => {
    expect(formatCountdown(3725000)).toBe('01:02:05');
    expect(formatCountdown(-10)).toBe('00:00:00');
  });
});
