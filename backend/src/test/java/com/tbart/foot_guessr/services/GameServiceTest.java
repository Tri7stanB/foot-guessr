package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.DailyChallengeDto;
import com.tbart.foot_guessr.dto.PlayerDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class GameServiceTest {
    private static final Instant NOON = Instant.parse("2026-12-28T11:00:00Z");

    @Autowired
    private GameService gameService;

    private DailyChallengeDto challengeAt(Instant instant) {
        return gameService.getDailyChallenge(instant).orElseThrow();
    }

    @Test
    void dailyChallenge_isTheSameAllDay() {
        DailyChallengeDto morning = challengeAt(Instant.parse("2026-12-27T23:00:00Z")); // minuit à Paris
        DailyChallengeDto evening = challengeAt(Instant.parse("2026-12-28T22:59:59Z"));

        assertThat(morning.date()).isEqualTo(LocalDate.of(2026, 12, 28));
        assertThat(morning.secondsUntilNext()).isEqualTo(24 * 3600);
        assertThat(evening.secondsUntilNext()).isEqualTo(1);
        assertThat(evening.players()).hasSize(5).isEqualTo(morning.players());
    }

    @Test
    void dailyChallenge_changesAtMidnightInParis() {
        DailyChallengeDto today = challengeAt(NOON);
        DailyChallengeDto tomorrow = challengeAt(Instant.parse("2026-12-28T23:00:00Z"));

        assertThat(tomorrow.date()).isEqualTo(today.date().plusDays(1));
        assertThat(tomorrow.players()).doesNotContainAnyElementsOf(today.players());
    }

    @Test
    void dailyChallenge_neverRepeatsAPlayerInADay_norServesOneWithoutClub() {
        for (int day = 0; day < 120; day++) {
            DailyChallengeDto challenge = challengeAt(NOON.plus(day, ChronoUnit.DAYS));

            Set<PlayerDto> distinct = new HashSet<>(challenge.players());
            assertThat(distinct).hasSize(5).allMatch(player -> !player.career().isEmpty());
        }
    }
}
