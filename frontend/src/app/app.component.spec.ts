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
});
