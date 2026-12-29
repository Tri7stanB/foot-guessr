import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';

import { Contract } from '../core/models';
import { contractYears, pitchRows } from '../core/pitch-layout';

/** Nombre de colonnes selon la largeur de l'écran, du plus large au plus étroit. */
const BREAKPOINTS = [
  { query: '(min-width: 1000px)', columns: 6 },
  { query: '(min-width: 640px)', columns: 4 },
];
const PHONE_COLUMNS = 3;

/** La carrière dessinée comme une action : une passe par club, jusqu'au ballon. */
@Component({
  selector: 'app-pitch',
  templateUrl: './pitch.component.html',
  styleUrl: './pitch.component.scss',
})
export class PitchComponent {
  readonly career = input.required<Contract[]>();
  /** Indique si le club à cette position est dévoilé. */
  readonly isRevealed = input.required<(index: number) => boolean>();
  readonly nextCost = input.required<number>();
  /** Nom du joueur, ou null tant qu'il reste à trouver. */
  readonly answer = input.required<string | null>();
  readonly reveal = output<number>();

  readonly years = contractYears;

  private readonly columns = signal(PHONE_COLUMNS);
  readonly rows = computed(() => pitchRows(this.career().length + 1, this.columns()));

  constructor() {
    const queries = BREAKPOINTS.map(({ query, columns }) => ({ list: matchMedia(query), columns }));
    const update = () =>
      this.columns.set(queries.find(({ list }) => list.matches)?.columns ?? PHONE_COLUMNS);

    update();
    queries.forEach(({ list }) => list.addEventListener('change', update));
    inject(DestroyRef).onDestroy(() =>
      queries.forEach(({ list }) => list.removeEventListener('change', update)),
    );
  }
}
