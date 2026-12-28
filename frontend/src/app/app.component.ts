import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { Player } from './core/models';
import {
  INFO_COSTS,
  WRONG_GUESS_COST,
  applyMode,
  clubsCost,
  remainingPoints,
} from './core/scoring';
import { BestScoreService } from './core/services/best-score.service';
import { PlayerService } from './core/services/player.service';

const ROUNDS_PER_GAME = 10;
/** Nombre de tirages tentés pour éviter de retomber sur un joueur déjà vu dans la partie. */
const MAX_DRAWS = 10;

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly playerService = inject(PlayerService);
  private readonly bestScoreService = inject(BestScoreService);

  readonly roundsPerGame = ROUNDS_PER_GAME;
  readonly infoCosts = INFO_COSTS;

  readonly player = signal<Player | null>(null);
  readonly error = signal<string | null>(null);
  readonly verification = signal<string | null>(null);
  readonly guess = signal('');

  readonly infos = signal(new Set<string>());
  private readonly wrongGuesses = signal(new Set<string>());

  /** true = mode facile (joueurs connus), false = mode difficile (toute la base). */
  readonly famousOnly = signal(true);

  readonly gameState = signal<'idle' | 'playing' | 'finished'>('idle');
  readonly round = signal(0);
  readonly totalScore = signal(0);
  readonly newRecord = signal(false);
  /** Points gagnés sur la manche, ou null tant qu'elle n'est pas terminée. */
  readonly roundScore = signal<number | null>(null);
  readonly bestScore = this.bestScoreService.bestScore;

  /** Points restants avant le multiplicateur : l'unité des coûts affichés sur les boutons. */
  readonly basePoints = computed(() =>
    remainingPoints(this.infos(), this.player()?.career.length ?? 0, this.wrongGuesses().size),
  );
  readonly pointsToWin = computed(() => applyMode(this.basePoints(), this.famousOnly()));

  readonly nextClubCost = computed(() => {
    const hidden = (this.player()?.career.length ?? 0) - 1;
    const revealed = [...this.infos()].filter((info) => info.startsWith('club-')).length;
    return clubsCost(revealed + 1, hidden) - clubsCost(revealed, hidden);
  });

  private readonly seenPlayers = new Set<string>();
  private playerRequest?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.playerRequest?.unsubscribe());
  }

  setMode(famousOnly: boolean): void {
    // Changer de mode en cours de partie fausserait le score.
    if (this.gameState() !== 'playing') {
      this.famousOnly.set(famousOnly);
    }
  }

  startGame(): void {
    this.seenPlayers.clear();
    this.totalScore.set(0);
    this.newRecord.set(false);
    this.round.set(1);
    this.gameState.set('playing');
    this.loadPlayer();
  }

  abandonGame(): void {
    this.playerRequest?.unsubscribe();
    this.resetRound();
    this.gameState.set('idle');
  }

  nextRound(): void {
    if (this.roundScore() === null) {
      return;
    }
    if (this.round() < ROUNDS_PER_GAME) {
      this.round.update((round) => round + 1);
      this.loadPlayer();
      return;
    }
    this.resetRound();
    this.newRecord.set(this.bestScoreService.submit(this.totalScore()));
    this.gameState.set('finished');
  }

  loadPlayer(): void {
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
  }

  private endRound(score: number): void {
    this.roundScore.set(score);
    this.totalScore.update((total) => total + score);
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
      const score = this.pointsToWin();
      this.endRound(score);
      this.verification.set(`Bonne réponse ! +${score} points`);
    } else if (this.wrongGuesses().has(answer)) {
      this.verification.set('Vous avez déjà proposé ce joueur.');
    } else {
      this.wrongGuesses.update((guesses) => new Set([...guesses, answer]));
      this.verification.set(`Ce n'est pas le bon joueur (−${WRONG_GUESS_COST}).`);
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

  /** Le premier club est offert, et tout est dévoilé une fois la manche terminée. */
  isInfoRevealed(info: string): boolean {
    return this.roundScore() !== null || info === 'club-0' || this.infos().has(info);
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
    this.verification.set('Manche perdue : 0 point.');
  }
}
