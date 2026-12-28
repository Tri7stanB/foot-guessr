import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'foot-guessr.best-score';

/** Meilleur score, conservé dans le navigateur. */
@Injectable({ providedIn: 'root' })
export class BestScoreService {
  private readonly best = signal(this.read());
  readonly bestScore = this.best.asReadonly();

  /** Enregistre le score s'il bat le record, et indique si c'est le cas. */
  submit(score: number): boolean {
    if (score <= this.best()) {
      return false;
    }
    this.best.set(score);
    try {
      localStorage.setItem(STORAGE_KEY, String(score));
    } catch {
      // Stockage indisponible : le record ne vaut que pour cette visite.
    }
    return true;
  }

  private read(): number {
    try {
      return Number(localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
      return 0;
    }
  }
}
