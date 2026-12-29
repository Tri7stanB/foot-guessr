package com.tbart.foot_guessr.dto;

import java.util.List;

/** Les premiers du classement, plus la ligne du joueur s'il est classé après eux. */
public record LeaderboardDto(long players, List<Entry> entries) {

    /** mine = true sur la ligne du navigateur qui demande le classement. */
    public record Entry(long rank, String pseudo, int points, boolean mine) {
    }
}
