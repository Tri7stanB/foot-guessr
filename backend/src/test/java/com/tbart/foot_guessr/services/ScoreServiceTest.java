package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.PlayerStatsDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class ScoreServiceTest {
    private static final String PELE = "Q12897";
    private static final String MARADONA = "Q17515";

    @Autowired
    private ScoreService scoreService;

    @Test
    void submit_averagesScoresOfThatPlayerOnly() {
        scoreService.submit(MARADONA, 100);

        assertThat(scoreService.submit(PELE, 85)).contains(new PlayerStatsDto(85, 1));
        assertThat(scoreService.submit(PELE, 0)).contains(new PlayerStatsDto(42.5, 2));
    }

    @Test
    void submit_refusesUnknownPlayersAndImpossibleScores() {
        assertThat(scoreService.submit("Q0", 50)).isEmpty();
        for (Integer points : new Integer[]{null, -1, 101}) {
            assertThatThrownBy(() -> scoreService.submit(PELE, points))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }
}
