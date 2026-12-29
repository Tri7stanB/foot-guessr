package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.DailyScoreDto;
import com.tbart.foot_guessr.dto.LeaderboardDto;
import com.tbart.foot_guessr.repositories.DailyScoreRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.util.regex.Pattern;

@Service
public class DailyScoreService {

    static final int LEADERBOARD_SIZE = 10;
    private static final int MAX_POINTS = GameService.DAILY_PLAYERS * ScoreService.MAX_POINTS;
    // Ni caractères invisibles ni symboles, qui permettraient d'imiter le pseudo d'un autre
    private static final Pattern PSEUDO = Pattern.compile("[\\p{L}\\p{N} _.'-]{2,20}");
    private static final Pattern BROWSER_ID = Pattern.compile("[0-9a-f]{32}");

    private final DailyScoreRepository repository;

    public DailyScoreService(DailyScoreRepository repository) {
        this.repository = repository;
    }

    public LeaderboardDto getLeaderboard(LocalDate date, String browserId) {
        return repository.leaderboardOf(date, browserId, LEADERBOARD_SIZE);
    }

    /**
     * Classe un défi terminé. Un navigateur n'est classé qu'une fois par jour : un second envoi ne
     * change rien. Lève DuplicateKeyException si le pseudo est déjà pris par quelqu'un d'autre.
     */
    public LeaderboardDto submit(LocalDate date, DailyScoreDto score, Instant now) {
        // La veille reste acceptée : on peut finir son défi juste après minuit
        LocalDate today = LocalDate.ofInstant(now, GameService.PARIS);
        check(date.equals(today) || date.equals(today.minusDays(1)), "Ce défi n'est plus ouvert.");
        check(score.points() != null && score.points() >= 0 && score.points() <= MAX_POINTS,
                "Les points doivent être entre 0 et " + MAX_POINTS + ".");
        check(score.browserId() != null && BROWSER_ID.matcher(score.browserId()).matches(),
                "Identifiant de navigateur invalide.");
        String pseudo = clean(score.pseudo());
        check(PSEUDO.matcher(pseudo).matches(), "Pseudo invalide.");

        try {
            repository.save(date, score.browserId(), pseudo, score.points());
        } catch (DuplicateKeyException e) {
            if (!repository.isRanked(date, score.browserId())) {
                throw e;
            }
        }
        return getLeaderboard(date, score.browserId());
    }

    private static String clean(String pseudo) {
        return pseudo == null
                ? ""
                : Normalizer.normalize(pseudo, Normalizer.Form.NFKC).strip().replaceAll("\\s+", " ");
    }

    private static void check(boolean valid, String message) {
        if (!valid) {
            throw new IllegalArgumentException(message);
        }
    }
}
