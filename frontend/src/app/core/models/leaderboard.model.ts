/** Miroir de com.tbart.foot_guessr.dto.LeaderboardDto */
export interface Leaderboard {
  players: number;
  /** Les premiers, plus la ligne du joueur s'il est classé après eux */
  entries: LeaderboardEntry[];
}

export interface LeaderboardEntry {
  rank: number;
  pseudo: string;
  points: number;
  /** true sur la ligne de ce navigateur */
  mine: boolean;
}
