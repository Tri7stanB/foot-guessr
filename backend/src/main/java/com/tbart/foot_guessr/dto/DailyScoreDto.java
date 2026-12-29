package com.tbart.foot_guessr.dto;

/** browserId : identifiant tiré au hasard par le navigateur, jamais renvoyé aux autres joueurs. */
public record DailyScoreDto(String browserId, String pseudo, Integer points) {
}
