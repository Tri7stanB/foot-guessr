package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.PlayerStatsDto;
import com.tbart.foot_guessr.repositories.PlayerRepository;
import com.tbart.foot_guessr.repositories.ScoreRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class ScoreService {

    static final int MAX_POINTS = 100;

    private final PlayerRepository playerRepository;
    private final ScoreRepository scoreRepository;

    public ScoreService(PlayerRepository playerRepository, ScoreRepository scoreRepository) {
        this.playerRepository = playerRepository;
        this.scoreRepository = scoreRepository;
    }

    /**
     * Enregistre une manche et renvoie la moyenne du footballeur, cette manche comprise.
     * Vide si le footballeur n'existe pas.
     */
    public Optional<PlayerStatsDto> submit(String wikidataId, Integer points) {
        if (points == null || points < 0 || points > MAX_POINTS) {
            throw new IllegalArgumentException("Les points doivent être entre 0 et " + MAX_POINTS + ".");
        }
        if (!playerRepository.existsByWikidataId(wikidataId)) {
            return Optional.empty();
        }
        scoreRepository.save(wikidataId, points);
        return Optional.of(scoreRepository.statsOf(wikidataId));
    }
}
