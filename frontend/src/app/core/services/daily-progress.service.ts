import { Injectable } from '@angular/core';

const STORAGE_KEY = 'foot-guessr.daily';

/** Avancement du défi du jour, tel qu'il est conservé dans le navigateur. */
export interface DailyProgress {
  date: string;
  round: number;
  /** Points des manches terminées, dans l'ordre */
  scores: number[];
  /** Indices dévoilés et mauvaises réponses de la manche en cours */
  infos: string[];
  wrongGuesses: string[];
  finished: boolean;
}

@Injectable({ providedIn: 'root' })
export class DailyProgressService {
  /** Avancement du défi de cette date, ou null s'il n'a pas été commencé. */
  load(date: string): DailyProgress | null {
    try {
      const progress: DailyProgress | null = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      return progress?.date === date ? progress : null;
    } catch {
      return null;
    }
  }

  save(progress: DailyProgress): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Stockage indisponible : le défi ne pourra pas être repris après un rechargement.
    }
  }
}
