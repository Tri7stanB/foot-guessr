import { Player } from './player.model';

/** Miroir de com.tbart.foot_guessr.dto.DailyChallengeDto */
export interface DailyChallenge {
  /** Format ISO, ex : '2026-12-28' */
  date: string;
  /** Secondes restantes avant le défi suivant (minuit, heure de Paris) */
  secondsUntilNext: number;
  players: Player[];
}
