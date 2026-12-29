package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.DailyScoreDto;
import com.tbart.foot_guessr.dto.LeaderboardDto;
import com.tbart.foot_guessr.dto.LeaderboardDto.Entry;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DuplicateKeyException;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Chaque test utilise sa propre date : la base est partagée. */
@SpringBootTest
class DailyScoreServiceTest {

    @Autowired
    private DailyScoreService service;

    private static String browser(int number) {
        return "%032x".formatted(number);
    }

    private LeaderboardDto submit(String date, int browser, String pseudo, Integer points) {
        return service.submit(LocalDate.parse(date), new DailyScoreDto(browser(browser), pseudo, points),
                Instant.parse(date + "T11:00:00Z"));
    }

    @Test
    void leaderboard_sharesRanksOnTies_andIsSeparateEachDay() {
        submit("2026-01-01", 1, "Hier", 500);
        submit("2026-01-02", 1, "Léa", 300);
        submit("2026-01-02", 2, "Tom", 450);
        LeaderboardDto board = submit("2026-01-02", 3, "  Zoé   B ", 450);

        assertThat(board.players()).isEqualTo(3);
        assertThat(board.entries()).containsExactly(
                new Entry(1, "Tom", 450, false),
                new Entry(1, "Zoé B", 450, true),
                new Entry(3, "Léa", 300, false));
    }

    @Test
    void leaderboard_keepsTheTopTen_plusThePlayer() {
        for (int i = 1; i <= 12; i++) {
            submit("2026-01-03", i, "Joueur " + i, 500 - i);
        }
        LocalDate date = LocalDate.parse("2026-01-03");

        assertThat(service.getLeaderboard(date, browser(12)).entries())
                .hasSize(11).last().isEqualTo(new Entry(12, "Joueur 12", 488, true));
        assertThat(service.getLeaderboard(date, "").entries()).hasSize(10).noneMatch(Entry::mine);
    }

    @Test
    void submit_ranksABrowserOnlyOnceADay() {
        submit("2026-01-04", 1, "Léa", 200);

        assertThat(submit("2026-01-04", 1, "Léa bis", 500).entries())
                .containsExactly(new Entry(1, "Léa", 200, true));
    }

    @Test
    void submit_refusesAPseudoAlreadyTakenThatDay() {
        submit("2026-01-05", 1, "Léa", 200);

        assertThatThrownBy(() -> submit("2026-01-05", 2, "LÉA", 500)).isInstanceOf(DuplicateKeyException.class);
        assertThat(submit("2026-01-06", 2, "LÉA", 500).players()).isEqualTo(1);
    }

    @Test
    void submit_refusesInvalidPseudosAndPoints() {
        for (String pseudo : new String[]{null, "", " a ", "a".repeat(21), "Lé\u200Ba", "<b>"}) {
            assertThatThrownBy(() -> submit("2026-01-07", 1, pseudo, 100))
                    .isInstanceOf(IllegalArgumentException.class);
        }
        for (Integer points : new Integer[]{null, -1, 501}) {
            assertThatThrownBy(() -> submit("2026-01-07", 1, "Léa", points))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Test
    void submit_acceptsYesterdayButNeitherOlderNorFutureChallenges() {
        LocalDate date = LocalDate.parse("2026-01-08");
        DailyScoreDto score = new DailyScoreDto(browser(1), "Léa", 100);

        for (String now : new String[]{"2026-01-07T22:59:00Z", "2026-01-09T23:00:00Z"}) {
            assertThatThrownBy(() -> service.submit(date, score, Instant.parse(now)))
                    .isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(service.submit(date, score, Instant.parse("2026-01-09T22:59:00Z")).players()).isEqualTo(1);
    }
}
