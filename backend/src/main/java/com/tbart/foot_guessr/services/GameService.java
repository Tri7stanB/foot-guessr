package com.tbart.foot_guessr.services;

import com.tbart.foot_guessr.dto.DailyChallengeDto;
import com.tbart.foot_guessr.dto.PlayerDto;
import com.tbart.foot_guessr.entities.Player;
import com.tbart.foot_guessr.repositories.PlayerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Random;

@Service
public class GameService {

    static final int DAILY_PLAYERS = 5;
    private static final ZoneId PARIS = ZoneId.of("Europe/Paris");

    private final PlayerRepository playerRepository;

    public GameService(PlayerRepository playerRepository) {
        this.playerRepository = playerRepository;
    }

    /**
     * Défi du jour à l'instant donné : les mêmes joueurs connus pour tout le monde, jusqu'à
     * minuit heure de Paris. Vide s'il n'y a pas assez de joueurs.
     */
    @Transactional(readOnly = true)
    public Optional<DailyChallengeDto> getDailyChallenge(Instant instant) {
        ZonedDateTime now = instant.atZone(PARIS);
        LocalDate date = now.toLocalDate();

        List<Player> players = pickPlayersOf(date);
        if (players.isEmpty()) {
            return Optional.empty();
        }

        ZonedDateTime midnight = date.plusDays(1).atStartOfDay(PARIS);
        return Optional.of(new DailyChallengeDto(
                date,
                Duration.between(now, midnight).toSeconds(),
                players.stream().map(PlayerDto::from).toList()));
    }

    /**
     * Rien n'est stocké : la date suffit à retrouver le tirage. Les joueurs connus sont mélangés
     * comme un paquet de cartes, dont on distribue 5 cartes par jour. Aucun joueur ne revient
     * donc avant la fin du paquet, qui est alors remélangé autrement (la graine est son numéro).
     */
    private List<Player> pickPlayersOf(LocalDate date) {
        // Le tri par identifiant Wikidata garantit le même ordre de départ après chaque import
        List<Player> deck = new ArrayList<>(
                playerRepository.findAllByFamousTrueAndCareerIsNotEmptyOrderByWikidataId());
        int daysPerDeck = deck.size() / DAILY_PLAYERS;
        if (daysPerDeck == 0) {
            return List.of();
        }

        long day = date.toEpochDay();
        Collections.shuffle(deck, new Random(Math.floorDiv(day, daysPerDeck)));

        int start = Math.floorMod(day, daysPerDeck) * DAILY_PLAYERS;
        return deck.subList(start, start + DAILY_PLAYERS);
    }
}
