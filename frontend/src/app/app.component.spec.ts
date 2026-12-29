import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { Player } from './core/models';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render title', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Foot Guessr');
  });

  const club = (name: string) => ({ name, country: '', league: '' });

  const testPlayer = (name: string): Player => ({
    wikidataId: `id-${name}`,
    name,
    birthDate: '1990-01-01',
    position: 'Milieu',
    nationality: 'France',
    retired: true,
    career: [
      { club: club('Formateur'), startYear: 2008, endYear: 2010, loan: false },
      { club: club('Propriétaire'), startYear: 2010, endYear: 2014, loan: false },
      { club: club('Emprunteur'), startYear: 2010, endYear: 2011, loan: true },
    ],
  });

  function setup(famousOnly = true) {
    const fixture = TestBed.createComponent(AppComponent);
    const httpMock = TestBed.inject(HttpTestingController);
    const game = fixture.componentInstance;
    const page = fixture.nativeElement as HTMLElement;

    const serve = (name: string) => {
      httpMock
        .expectOne(`/api/players/random?famousOnly=${famousOnly}`)
        .flush(testPlayer(name));
      fixture.detectChanges();
    };
    const propose = (name: string) => {
      game.guess.set(name);
      game.submitGuess();
      fixture.detectChanges();
    };

    game.setMode(famousOnly);
    game.startGame();
    return { fixture, game, page, serve, propose };
  }

  it('révèle un seul club quand deux contrats commencent la même année, et signale le prêt', () => {
    const { fixture, page, serve } = setup();
    serve('Joueur Test');

    const career = page.querySelector('#career')!;
    expect(career.textContent).toContain('Formateur');
    career.querySelectorAll('button')[1].click();
    fixture.detectChanges();

    expect(career.querySelectorAll('button').length).toBe(1);
    expect(career.textContent).toContain('Emprunteur (prêt)');
    expect(career.textContent).not.toContain('Propriétaire');
  });

  it('retire le coût des indices et des mauvaises réponses, puis crédite la manche', () => {
    const { game, page, serve, propose } = setup();
    serve('Joueur Test');
    game.revealInfo('club-1');
    game.revealInfo('position');
    propose('Mauvais');
    propose('mauvais');
    propose('   ');
    expect(game.pointsToWin()).toBe(60);

    propose('Joueur Test');
    propose('Joueur Test');
    expect(game.totalScore()).toBe(60);
    expect(page.querySelector('#career')!.textContent).toContain('Emprunteur');
  });

  it('multiplie la manche par 1,5 en mode difficile', () => {
    const { game, serve, propose } = setup(false);
    serve('Joueur Test');
    game.revealInfo('nationality');
    propose('Joueur Test');
    expect(game.totalScore()).toBe(135);
  });

  for (const [name, answer] of [
    ['Zlatan Ibrahimović', 'ibrahimovic'],
    ['Yoshito Ōkubo', 'Okubo'],
    ['Hakan Şükür', 'sukur'],
    ['Ole Gunnar Solskjær', 'Gunnar Solskjaer'],
  ]) {
    it(`accepte « ${answer} » pour ${name}`, () => {
      const { game, serve, propose } = setup();
      serve(name);
      propose(answer);
      expect(game.roundScore()).toBe(100);
    });
  }

  it('envoie les points hors multiplicateur et affiche la moyenne au barème du mode', () => {
    const { fixture, game, page, serve, propose } = setup(false);
    serve('Joueur Test');
    game.revealInfo('nationality');
    propose('Joueur Test');

    const request = TestBed.inject(HttpTestingController).expectOne(
      '/api/players/id-Joueur Test/scores',
    );
    expect(request.request.body).toEqual({ points: 90 });
    request.flush({ average: 60, plays: 12 });
    fixture.detectChanges();
    expect(page.querySelector('.average')!.textContent).toContain('90 points (12 parties)');
  });

  it('ignore une moyenne arrivée après le passage au joueur suivant', () => {
    const { game, serve } = setup();
    serve('Joueur A');
    game.revealName();
    game.nextRound();
    serve('Joueur B');
    const request = TestBed.inject(HttpTestingController).expectOne('/api/players/id-Joueur A/scores');
    expect(request.request.body).toEqual({ points: 0 });
    request.flush({ average: 60, plays: 12 });
    expect(game.stats()).toBeNull();
  });

  it('ne rapporte rien quand le nom est révélé', () => {
    const { game, serve, propose } = setup();
    serve('Joueur Test');
    game.revealName();
    propose('Joueur Test');
    expect(game.totalScore()).toBe(0);
    expect(game.roundScore()).toBe(0);
  });

  it('retire un autre joueur quand le tirage est déjà passé dans la partie', () => {
    const { game, serve } = setup();
    serve('Joueur A');
    game.revealName();
    game.nextRound();
    serve('Joueur A');
    expect(game.player()).toBeNull();
    serve('Joueur B');
    expect(game.player()!.name).toBe('Joueur B');
  });

  it('termine la partie après 10 joueurs et garde le meilleur score', () => {
    const { fixture, game, page, serve, propose } = setup();
    for (let i = 1; i <= 10; i++) {
      serve(`Joueur ${i}`);
      propose(`Joueur ${i}`);
      game.nextRound();
    }
    fixture.detectChanges();

    expect(game.gameState()).toBe('finished');
    expect(page.querySelector('#final-score')!.textContent).toContain('1000');
    expect(page.textContent).toContain('Nouveau record');
    expect(localStorage.getItem('foot-guessr.best-score')).toBe('1000');
  });

  describe('défi du jour', () => {
    function openDaily(date = '2026-12-28') {
      const fixture = TestBed.createComponent(AppComponent);
      const game = fixture.componentInstance;
      game.startDaily();
      TestBed.inject(HttpTestingController)
        .expectOne('/api/daily')
        .flush({
          date,
          secondsUntilNext: 3600,
          players: ['A', 'B', 'C', 'D', 'E'].map((name) => testPlayer(`Joueur ${name}`)),
        });
      fixture.detectChanges();

      const propose = (name: string) => {
        game.guess.set(name);
        game.submitGuess();
        fixture.detectChanges();
      };
      return { fixture, game, page: fixture.nativeElement as HTMLElement, propose };
    }

    it('reprend après un rechargement avec les indices et mauvaises réponses déjà payés', () => {
      const first = openDaily();
      first.propose('Joueur A');
      first.game.nextRound();
      first.game.revealInfo('nationality');
      first.propose('Mauvais');
      first.fixture.destroy();

      const { game } = openDaily();
      expect(game.round()).toBe(2);
      expect(game.player()!.name).toBe('Joueur B');
      expect(game.totalScore()).toBe(100);
      expect(game.pointsToWin()).toBe(85);
    });

    it('ne fait pas rejouer une manche terminée juste avant le rechargement', () => {
      const first = openDaily();
      first.game.revealName();
      first.fixture.detectChanges();
      first.fixture.destroy();

      const { game, propose } = openDaily();
      propose('Joueur A');
      expect(game.roundScore()).toBe(0);
      expect(game.totalScore()).toBe(0);
    });

    it('ne se joue qu’une fois par jour, sans toucher au meilleur score', () => {
      const first = openDaily();
      first.game.famousOnly.set(false);
      for (const name of ['A', 'B', 'C', 'D', 'E']) {
        first.propose(`Joueur ${name}`);
        first.game.nextRound();
      }
      first.fixture.detectChanges();
      first.fixture.destroy();

      const { game, page } = openDaily();
      expect(game.gameState()).toBe('finished');
      expect(page.querySelector('#final-score')!.textContent).toContain('500');
      expect(page.querySelector('#countdown')!.textContent).toMatch(/01:00:00|00:59:5\d/);
      expect(game.bestScore()).toBe(0);

      expect(openDaily('2026-12-29').game.gameState()).toBe('playing');
    });

    it('garde le défi en cours quand on joue une partie libre entre-temps', () => {
      const { fixture, game, propose } = openDaily();
      propose('Joueur A');
      game.abandonGame();
      fixture.detectChanges();
      game.startGame();
      fixture.detectChanges();
      game.abandonGame();

      const resumed = openDaily().game;
      expect(resumed.totalScore()).toBe(100);
      expect(resumed.roundScore()).toBe(100);
    });
  });
});
