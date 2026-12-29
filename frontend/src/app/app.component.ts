import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { formatCountdown, shareText } from './core/daily';
import { DailyChallenge, Player, PlayerStats } from './core/models';
import {
  INFO_COSTS,
  WRONG_GUESS_COST,
  applyMode,
  clubsCost,
  remainingPoints,
} from './core/scoring';
import { BestScoreService } from './core/services/best-score.service';
import { DailyProgressService } from './core/services/daily-progress.service';
import { PlayerService } from './core/services/player.service';
import { LeaderboardComponent } from './leaderboard/leaderboard.component';
import { PitchComponent } from './pitch/pitch.component';

const ROUNDS_PER_GAME = 10;
/** Nombre de tirages tentés pour éviter de retomber sur un joueur déjà vu dans la partie. */
const MAX_DRAWS = 10;

@Component({
  selector: 'app-root',
  imports: [LeaderboardComponent, PitchComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly playerService = inject(PlayerService);
  private readonly bestScoreService = inject(BestScoreService);

  private readonly dailyProgress = inject(DailyProgressService);

  readonly infoCosts = INFO_COSTS;
  readonly infoFields = [
    { key: 'position', label: 'Poste' },
    { key: 'nationality', label: 'Nationalité' },
    { key: 'birthDate', label: 'Naissance' },
  ] as const;

  readonly player = signal<Player | null>(null);
  readonly error = signal<string | null>(null);
  readonly verification = signal<string | null>(null);
  readonly guess = signal('');

  readonly infos = signal(new Set<string>());
  private readonly wrongGuesses = signal(new Set<string>());

  /** true = mode facile (joueurs connus), false = mode difficile (toute la base). */
  readonly famousOnly = signal(true);

  /** Défi du jour affiché (en cours ou terminé), ou null en partie libre. */
  readonly daily = signal<DailyChallenge | null>(null);
  readonly roundsPerGame = computed(() => this.daily()?.players.length ?? ROUNDS_PER_GAME);
  /** Points de chaque manche terminée de la partie. */
  readonly scores = signal<number[]>([]);
  readonly shareMessage = signal<string | null>(null);
  private readonly nextDailyAt = signal(0);
  private readonly now = signal(Date.now());
  /** Temps avant le prochain défi, ou null s'il est déjà disponible. */
  readonly countdown = computed(() => {
    const remaining = this.nextDailyAt() - this.now();
    return remaining > 0 ? formatCountdown(remaining) : null;
  });

  readonly gameState = signal<'idle' | 'playing' | 'finished'>('idle');
  readonly round = signal(0);
  readonly totalScore = signal(0);
  readonly newRecord = signal(false);
  /** Points gagnés sur la manche, ou null tant qu'elle n'est pas terminée. */
  readonly roundScore = signal<number | null>(null);
  /** Résultats de tous les joueurs sur ce footballeur, une fois la manche terminée. */
  readonly stats = signal<PlayerStats | null>(null);
  /** Moyenne ramenée au barème du mode, pour être comparable aux points de la manche. */
  readonly averageScore = computed(() =>
    applyMode(Math.round(this.stats()?.average ?? 0), this.noMultiplier()),
  );
  readonly bestScore = this.bestScoreService.bestScore;

  /** Une pastille par joueur de la partie : son score, ou son numéro s'il reste à jouer. */
  readonly pips = computed(() =>
    Array.from({ length: this.roundsPerGame() }, (_, i) => {
      const score = this.scores()[i];
      if (score !== undefined) {
        return { text: score, state: score > 0 ? 'won' : 'lost' };
      }
      return { text: i + 1, state: i === this.round() - 1 ? 'current' : '' };
    }),
  );

  /** Points restants avant le multiplicateur : l'unité des coûts affichés sur les boutons. */
  readonly basePoints = computed(() =>
    remainingPoints(this.infos(), this.player()?.career.length ?? 0, this.wrongGuesses().size),
  );
  /** Le défi du jour suit le barème du mode facile, quel que soit le mode sélectionné. */
  readonly noMultiplier = computed(() => this.daily() !== null || this.famousOnly());
  readonly pointsToWin = computed(() => applyMode(this.basePoints(), this.noMultiplier()));

  readonly nextClubCost = computed(() => {
    const hidden = (this.player()?.career.length ?? 0) - 1;
    const revealed = [...this.infos()].filter((info) => info.startsWith('club-')).length;
    return clubsCost(revealed + 1, hidden) - clubsCost(revealed, hidden);
  });

  private readonly seenPlayers = new Set<string>();
  private playerRequest?: Subscription;

  constructor() {
    const clock = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(clock);
      this.playerRequest?.unsubscribe();
    });

    // Chaque indice, réponse ou manche du défi est enregistré aussitôt : recharger la page
    // ne permet donc ni de rejouer, ni de récupérer des points.
    effect(() => {
      const daily = this.daily();
      if (daily) {
        this.dailyProgress.save({
          date: daily.date,
          round: this.round(),
          scores: this.scores(),
          infos: [...this.infos()],
          wrongGuesses: [...this.wrongGuesses()],
          finished: this.gameState() === 'finished',
        });
      }
    });
  }

  setMode(famousOnly: boolean): void {
    // Changer de mode en cours de partie fausserait le score.
    if (this.gameState() !== 'playing') {
      this.famousOnly.set(famousOnly);
    }
  }

  /** Commence le défi du jour, le reprend où il en était, ou réaffiche son résultat. */
  startDaily(): void {
    this.playerRequest?.unsubscribe();
    this.error.set(null);
    this.playerRequest = this.playerService.getDailyChallenge().subscribe({
      next: (daily) => this.openDaily(daily),
      error: () => this.error.set('Impossible de charger le défi du jour.'),
    });
  }

  private openDaily(daily: DailyChallenge): void {
    const progress = this.dailyProgress.load(daily.date);
    const round = progress?.round ?? 1;
    const scores = progress?.scores ?? [];

    this.resetRound();
    this.shareMessage.set(null);
    this.daily.set(daily);
    this.now.set(Date.now());
    this.nextDailyAt.set(Date.now() + daily.secondsUntilNext * 1000);
    this.round.set(round);
    this.scores.set(scores);
    this.totalScore.set(scores.reduce((sum, score) => sum + score, 0));

    if (progress?.finished) {
      this.gameState.set('finished');
      return;
    }
    this.infos.set(new Set(progress?.infos));
    this.wrongGuesses.set(new Set(progress?.wrongGuesses));
    this.roundScore.set(scores[round - 1] ?? null);
    this.player.set(daily.players[round - 1]);
    this.gameState.set('playing');
  }

  async shareDaily(): Promise<void> {
    const daily = this.daily();
    if (!daily) {
      return;
    }
    const text = shareText(daily.date, this.scores(), location.origin);
    try {
      await navigator.clipboard.writeText(text);
      this.shareMessage.set('Résultat copié !');
    } catch {
      // Copie refusée par le navigateur : on affiche le texte pour une copie à la main.
      this.shareMessage.set(text);
    }
  }

  startGame(): void {
    this.daily.set(null);
    this.seenPlayers.clear();
    this.scores.set([]);
    this.totalScore.set(0);
    this.newRecord.set(false);
    this.round.set(1);
    this.gameState.set('playing');
    this.loadPlayer();
  }

  /** Quitte la partie. Un défi du jour reste enregistré et pourra être repris. */
  abandonGame(): void {
    this.daily.set(null);
    this.playerRequest?.unsubscribe();
    this.resetRound();
    this.gameState.set('idle');
  }

  nextRound(): void {
    if (this.roundScore() === null) {
      return;
    }
    // Sur téléphone, on quitte souvent la manche tout en bas du terrain.
    window.scrollTo({ top: 0 });
    const daily = this.daily();
    if (this.round() < this.roundsPerGame()) {
      this.round.update((round) => round + 1);
      if (daily) {
        this.resetRound();
        this.player.set(daily.players[this.round() - 1]);
      } else {
        this.loadPlayer();
      }
      return;
    }
    this.resetRound();
    if (daily) {
      // Barème sur 500 : le défi ne compte pas pour le meilleur score des parties libres.
      this.gameState.set('finished');
      return;
    }
    this.newRecord.set(this.bestScoreService.submit(this.totalScore()));
    this.gameState.set('finished');
  }

  /** En partie libre l'erreur vient du tirage d'un joueur, sinon du chargement du défi. */
  retry(): void {
    if (this.gameState() === 'playing') {
      this.loadPlayer();
    } else {
      this.startDaily();
    }
  }

  private loadPlayer(): void {
    this.resetRound();
    this.drawPlayer(MAX_DRAWS);
  }

  private drawPlayer(drawsLeft: number): void {
    this.playerRequest?.unsubscribe();
    this.playerRequest = this.playerService.getRandomPlayer(this.famousOnly()).subscribe({
      next: (player) => {
        const key = `${player.name}|${player.birthDate}`;
        if (this.seenPlayers.has(key) && drawsLeft > 1) {
          this.drawPlayer(drawsLeft - 1);
          return;
        }
        this.seenPlayers.add(key);
        this.player.set(player);
      },
      error: (response) =>
        this.error.set(
          response.status === 404
            ? 'Aucun joueur disponible dans ce mode.'
            : "Impossible de joindre l'API.",
        ),
    });
  }

  private resetRound(): void {
    this.player.set(null);
    this.error.set(null);
    this.verification.set(null);
    this.guess.set('');
    this.infos.set(new Set<string>());
    this.wrongGuesses.set(new Set<string>());
    this.roundScore.set(null);
    this.stats.set(null);
  }

  /** `basePoints` : points avant le multiplicateur, pour une moyenne commune aux deux modes. */
  private endRound(basePoints: number): void {
    const score = applyMode(basePoints, this.noMultiplier());
    this.sendScore(basePoints);
    this.roundScore.set(score);
    this.totalScore.update((total) => total + score);
    this.scores.update((scores) => [...scores, score]);
  }

  /** La moyenne est un bonus : si l'envoi échoue, la partie continue sans elle. */
  private sendScore(points: number): void {
    const player = this.player();
    if (!player) {
      return;
    }
    // Pas d'annulation au passage à la manche suivante : le score serait perdu.
    this.playerService.submitScore(player.wikidataId, points).subscribe({
      next: (stats) => {
        if (this.player() === player) {
          this.stats.set(stats);
        }
      },
      error: () => {},
    });
  }

  onGuessInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.guess.set(input.value);
  }

  submitGuess(): void {
    const currentPlayer = this.player();
    const answer = this.normalize(this.guess());
    if (!currentPlayer || this.roundScore() !== null || !answer) {
      return;
    }

    if (this.acceptedAnswers(currentPlayer.name).includes(answer)) {
      this.endRound(this.basePoints());
      this.verification.set('Bonne réponse');
    } else if (this.wrongGuesses().has(answer)) {
      this.verification.set('Déjà proposé');
    } else {
      this.wrongGuesses.update((guesses) => new Set([...guesses, answer]));
      this.verification.set(`Raté, −${WRONG_GUESS_COST}`);
    }
  }

  /**
   * Nom complet, plus le nom de famille seul — c'est-à-dire tout ce qui suit le premier
   * espace, ce qui conserve les particules (« van Persie », « De Bruyne »).
   */
  private acceptedAnswers(name: string): string[] {
    const answers = [name];

    const firstSpace = name.indexOf(' ');
    if (firstSpace !== -1) {
      answers.push(name.slice(firstSpace + 1));
    }

    return answers.map((answer) => this.normalize(answer));
  }

  /** Minuscules, espaces superflus et accents retirés, pour accepter « pele » comme « Pelé ». */
  private normalize(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/æ/g, 'ae');
  }

  /** Tout est dévoilé une fois la manche terminée. */
  isInfoRevealed(info: string): boolean {
    return this.roundScore() !== null || this.infos().has(info);
  }

  /** Nouvelle fonction à chaque indice, pour que le terrain se redessine. */
  readonly isClubRevealed = computed(() => {
    const infos = this.infos();
    const finished = this.roundScore() !== null;
    return (index: number) => finished || index === 0 || infos.has(`club-${index}`);
  });

  infoValue(player: Player, key: keyof typeof INFO_COSTS): string {
    // '1989-07-16' -> '16/07/1989'
    return key === 'birthDate' ? player.birthDate.split('-').reverse().join('/') : player[key];
  }

  revealInfo(info: string): void {
    this.infos.update((currentInfos) => new Set([...currentInfos, info]));
  }

  /** Dévoiler le nom met fin à la manche, sans aucun point. */
  revealName(): void {
    if (this.roundScore() !== null) {
      return;
    }
    this.endRound(0);
    this.verification.set('0 point');
  }
}
