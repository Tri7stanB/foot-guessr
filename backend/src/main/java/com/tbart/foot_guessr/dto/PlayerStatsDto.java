package com.tbart.foot_guessr.dto;

/** average est sur 100, sans le multiplicateur du mode Difficile. */
public record PlayerStatsDto(double average, long plays) {
}
