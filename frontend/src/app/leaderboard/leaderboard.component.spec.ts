import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { LeaderboardComponent } from './leaderboard.component';

describe('LeaderboardComponent', () => {
  const isScores = ({ url }: { url: string }) => url === '/api/daily/2026-12-28/scores';
  const lea = { rank: 1, pseudo: 'Léa', points: 450, mine: false };
  const tom = { rank: 2, pseudo: 'Tom', points: 300, mine: true };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LeaderboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function open() {
    const fixture = TestBed.createComponent(LeaderboardComponent);
    fixture.componentRef.setInput('date', '2026-12-28');
    fixture.componentRef.setInput('points', 300);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const send = (pseudo: string) => {
      fixture.componentInstance.pseudo.set(pseudo);
      page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    return { fixture, http, page, send };
  }

  it('inscrit le joueur, met sa ligne en valeur et retient son pseudo', () => {
    const { fixture, http, page, send } = open();
    const get = http.expectOne(isScores);
    get.flush({ players: 1, entries: [lea] });
    fixture.detectChanges();

    send(' Tom ');
    send(' Tom ');
    const post = http.expectOne(isScores);
    expect(post.request.body).toEqual({
      browserId: get.request.params.get('browserId'),
      pseudo: 'Tom',
      points: 300,
    });
    expect(post.request.body.browserId).toMatch(/^[0-9a-f]{32}$/);
    post.flush({ players: 2, entries: [lea, tom] });
    fixture.detectChanges();

    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('.mine')!.textContent).toContain('Tom');
    expect(open().fixture.componentInstance.pseudo()).toBe('Tom');
  });

  it('laisse choisir un autre pseudo quand il est déjà pris', () => {
    const { fixture, http, page, send } = open();
    http.expectOne(isScores).flush({ players: 1, entries: [lea] });
    fixture.detectChanges();
    send('Léa');
    http.expectOne(isScores).flush(null, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(page.querySelector('.error')!.textContent).toContain('déjà pris');
    send('Léa 2');
    http.expectOne(isScores);
  });

  it('propose de réessayer quand le classement est indisponible', () => {
    const { fixture, http, page } = open();
    http.expectOne(isScores).flush(null, { status: 500, statusText: 'Erreur' });
    fixture.detectChanges();
    page.querySelector('button')!.click();
    http.expectOne(isScores).flush({ players: 0, entries: [] });
    fixture.detectChanges();
    expect(page.textContent).toContain("Personne n'est encore classé");
  });
});
