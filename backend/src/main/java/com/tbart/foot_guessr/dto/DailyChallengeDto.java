package com.tbart.foot_guessr.dto;

import java.time.LocalDate;
import java.util.List;

/** secondsUntilNext évite au front de dépendre de l'horloge et du fuseau du joueur. */
public record DailyChallengeDto(
        LocalDate date,
        long secondsUntilNext,
        List<PlayerDto> players
) {
}
