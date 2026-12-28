package com.tbart.foot_guessr.config;

import com.tbart.foot_guessr.dto.PlayerDto;
import com.tbart.foot_guessr.entities.Player;
import com.tbart.foot_guessr.repositories.PlayerRepository;
import com.tbart.foot_guessr.services.PlayerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

/** Vérifie les carrières importées depuis les vrais fichiers CSV. */
@SpringBootTest
class DataImporterTest {

    @Autowired
    private PlayerRepository playerRepository;

    @Autowired
    private PlayerService playerService;

    @Test
    void playerNames_haveNoLostCharacters() {
        assertThat(playerRepository.findAll())
                .extracting(Player::getName)
                .contains("Zlatan Ibrahimović", "Ivan Rakitić")
                .noneMatch(name -> name.contains("?"));
    }

    @Test
    void mascheranoCareer_includesBarcelonaAndLiverpoolLoan() {
        Long id = playerRepository.findAll().stream()
                .filter(player -> "Q161571".equals(player.getWikidataId()))
                .map(Player::getId)
                .findFirst().orElseThrow();

        PlayerDto mascherano = playerService.getPlayerById(id);

        assertThat(mascherano.career())
                .extracting(step -> step.club().name(), step -> step.startYear(), step -> step.endYear(), step -> step.loan())
                .containsExactly(
                        tuple("Club Atlético River Plate", 2003, 2005, false),
                        tuple("Corinthians Paulista", 2005, 2006, false),
                        tuple("West Ham United FC", 2006, 2008, false),
                        tuple("Liverpool FC", 2007, 2008, true),
                        tuple("Liverpool FC", 2008, 2010, false),
                        tuple("FC Barcelone", 2010, 2018, false),
                        tuple("Hebei China Fortune FC", 2018, 2019, false),
                        tuple("Estudiantes de La Plata", 2020, 2020, false));
    }
}
