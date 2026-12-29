import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Leaderboard } from '../models';

const BROWSER_ID_KEY = 'foot-guessr.browser-id';
const PSEUDO_KEY = 'foot-guessr.pseudo';

/** Classement du défi du jour. Sans comptes, un joueur est reconnu par son navigateur. */
@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private readonly http = inject(HttpClient);
  private readonly browserId = this.loadBrowserId();

  /** GET /api/daily/{date}/scores */
  get(date: string): Observable<Leaderboard> {
    return this.http.get<Leaderboard>(this.url(date), { params: { browserId: this.browserId } });
  }

  /** POST /api/daily/{date}/scores — erreur 409 si le pseudo est déjà pris ce jour-là. */
  submit(date: string, pseudo: string, points: number): Observable<Leaderboard> {
    return this.http.post<Leaderboard>(this.url(date), {
      browserId: this.browserId,
      pseudo,
      points,
    });
  }

  /** Dernier pseudo utilisé, pour ne pas le retaper chaque jour. */
  savedPseudo(): string {
    return this.read(PSEUDO_KEY) ?? '';
  }

  savePseudo(pseudo: string): void {
    this.write(PSEUDO_KEY, pseudo);
  }

  private url(date: string): string {
    return `${environment.apiUrl}/daily/${date}/scores`;
  }

  private loadBrowserId(): string {
    const saved = this.read(BROWSER_ID_KEY);
    if (saved && /^[0-9a-f]{32}$/.test(saved)) {
      return saved;
    }
    // Pas de crypto.randomUUID : indisponible en http, donc en test local sur téléphone
    const id = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    this.write(BROWSER_ID_KEY, id);
    return id;
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Stockage indisponible : la valeur ne vaut que pour cette visite.
    }
  }
}
