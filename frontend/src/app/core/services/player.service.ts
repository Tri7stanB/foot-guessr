import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { DailyChallenge, Player, PlayerStats } from '../models';

@Injectable({ providedIn: 'root' })
export class PlayerService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/players`;

  /** GET /api/players/random — `famousOnly` restreint le tirage aux joueurs connus. */
  getRandomPlayer(famousOnly: boolean): Observable<Player> {
    return this.http.get<Player>(`${this.baseUrl}/random`, { params: { famousOnly } });
  }

  /** GET /api/players/{id} */
  getPlayerById(id: number): Observable<Player> {
    return this.http.get<Player>(`${this.baseUrl}/${id}`);
  }

  /** POST /api/players/{wikidataId}/scores — enregistre une manche et renvoie la moyenne. */
  submitScore(wikidataId: string, points: number): Observable<PlayerStats> {
    return this.http.post<PlayerStats>(`${this.baseUrl}/${wikidataId}/scores`, { points });
  }

  /** GET /api/daily — les 5 joueurs du jour, les mêmes pour tout le monde. */
  getDailyChallenge(): Observable<DailyChallenge> {
    return this.http.get<DailyChallenge>(`${environment.apiUrl}/daily`);
  }
}
