import { contractYears, pitchRows } from './pitch-layout';

describe('pitchRows', () => {
  it('garde une carrière courte sur une seule rangée qui occupe toute la largeur', () => {
    const rows = pitchRows(4, 6);
    expect(rows.length).toBe(1);
    expect(rows[0].columns).toBe(4);
    expect(rows[0].from).toBeNull();
    expect(rows[0].to).toBeNull();
  });

  for (const columns of [3, 4, 6]) {
    it(`enchaîne 19 étapes en serpentin sur ${columns} colonnes`, () => {
      const rows = pitchRows(19, columns);
      const indexes = rows.flatMap((row) => row.nodes.map((node) => node.index));
      expect(indexes).toEqual(Array.from({ length: 19 }, (_, i) => i));

      for (let i = 1; i < rows.length; i++) {
        expect(rows[i].from!.x).toBe(rows[i - 1].to!.x);
      }
      expect(rows[rows.length - 1].to).toBeNull();
    });
  }
});

describe('contractYears', () => {
  const club = { name: 'Club', country: '', league: '' };

  it('résume la période passée au club', () => {
    expect(contractYears({ club, startYear: 2006, endYear: 2007, loan: false })).toBe('2006–2007');
    expect(contractYears({ club, startYear: 2006, endYear: 2006, loan: false })).toBe('2006');
    expect(contractYears({ club, startYear: 2023, endYear: null, loan: false })).toBe('depuis 2023');
  });
});
