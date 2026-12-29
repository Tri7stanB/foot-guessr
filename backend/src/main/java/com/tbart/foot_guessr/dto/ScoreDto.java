package com.tbart.foot_guessr.dto;

/** Points d'une manche, sur 100. Integer et non int : un champ absent doit être refusé, pas valoir 0. */
public record ScoreDto(Integer points) {
}
