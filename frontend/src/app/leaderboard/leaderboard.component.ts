import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Leaderboard } from '../core/models';
import { LeaderboardService } from '../core/services/leaderboard.service';

/** Classement d'un défi du jour terminé, avec l'inscription du joueur sous un pseudo. */
@Component({
  selector: 'app-leaderboard',
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.scss',
})
export class LeaderboardComponent implements OnInit {
  private readonly leaderboardService = inject(LeaderboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly date = input.required<string>();
  readonly points = input.required<number>();

  readonly leaderboard = signal<Leaderboard | null>(null);
  readonly ranked = computed(() => this.leaderboard()?.entries.some((entry) => entry.mine) ?? false);
  readonly loadFailed = signal(false);
  readonly pseudo = signal(this.leaderboardService.savedPseudo());
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadFailed.set(false);
    this.leaderboardService
      .get(this.date())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (leaderboard) => this.leaderboard.set(leaderboard),
        error: () => this.loadFailed.set(true),
      });
  }

  onPseudoInput(event: Event): void {
    this.pseudo.set((event.target as HTMLInputElement).value);
  }

  submit(): void {
    const pseudo = this.pseudo().trim();
    if (this.sending()) {
      return;
    }
    if (pseudo.length < 2) {
      this.error.set('Il faut au moins 2 caractères.');
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.leaderboardService
      .submit(this.date(), pseudo, this.points())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (leaderboard) => {
          this.leaderboardService.savePseudo(pseudo);
          this.leaderboard.set(leaderboard);
          this.sending.set(false);
        },
        error: (response) => {
          this.error.set(this.errorMessage(response.status));
          this.sending.set(false);
        },
      });
  }

  private errorMessage(status: number): string {
    switch (status) {
      case 409:
        return "Ce pseudo est déjà pris aujourd'hui.";
      case 400:
        return 'Utilise seulement des lettres et des chiffres.';
      default:
        return "Ton score n'a pas pu être envoyé. Réessaie.";
    }
  }
}
